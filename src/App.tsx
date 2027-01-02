import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { fetchManifest, fetchScenarioCartridge } from './adapters/cartridgeLoader.ts';
import { createScormSession, type ScormSession } from './adapters/scormAdapter.ts';
import {
  clearQuarantineBlob,
  exportStoreBackupJson,
  hydrateScormStore,
  importStoreBackupJson,
  loadInitialStoreForMode,
  loadPersistedStore,
  saveStoreForMode,
  STORAGE_KEY,
  wipePersistedStore,
} from './adapters/storageAdapter.ts';
import { resolveFeedbackVisibility } from './core/feedbackPolicy.ts';
import {
  isScormSingleActivityLocked,
  parseFeedbackModeFromSearch,
  parseScenarioIdFromSearch,
  resolveScenarioRoute,
} from './core/routing.ts';
import {
  evaluateAttempt,
  recordSubmittedAttempt,
  resetScenarioForRetry,
} from './core/scoring.ts';
import type {
  LearnerFlagsMap,
  PersistedStoreV1,
  ScenarioCartridge,
  ScenarioManifest,
} from './core/types.ts';
import { createDefaultScenarioRecord } from './core/validation.ts';
import { CrmPane, type CrmTabId } from './ui/CrmPane.tsx';
import { DisclaimerBanner } from './ui/DisclaimerBanner.tsx';
import { RouteNotice } from './ui/RouteNotice.tsx';
import { ScenarioHub } from './ui/ScenarioHub.tsx';
import { SoaPane } from './ui/SoaPane.tsx';
import { ToolkitModal } from './ui/ToolkitModal.tsx';
import { TopBar } from './ui/TopBar.tsx';

const DEFAULT_HUB_DISCLAIMER =
  'SYNTHETIC TRAINING SIMULATOR ONLY: All client profiles, practices, and financial figures are 100% fictional and designed strictly for PlanCheck (Australian Paraplanning QA Simulator) training. Nothing in this application constitutes personal or general financial product advice.';

function downloadTextFile(filename: string, content: string, mime = 'application/json') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export default function App() {
  const [scormSession] = useState<ScormSession>(() => createScormSession());
  const scormActive = scormSession.isAvailable;

  const [manifest, setManifest] = useState<ScenarioManifest | null>(null);
  const [manifestError, setManifestError] = useState<string | null>(null);
  const [manifestLoading, setManifestLoading] = useState(true);

  const [initialScenarioParam] = useState<string | null>(() =>
    parseScenarioIdFromSearch(window.location.search)
  );
  const [feedbackMode] = useState(() => parseFeedbackModeFromSearch(window.location.search));
  const [scenarioParam, setScenarioParam] = useState<string | null>(() => initialScenarioParam);
  const singleActivityLocked = isScormSingleActivityLocked(scormActive, initialScenarioParam);

  const [cartridge, setCartridge] = useState<ScenarioCartridge | null>(null);
  const [cartridgeLoading, setCartridgeLoading] = useState(false);
  const [cartridgeError, setCartridgeError] = useState<string | null>(null);

  const [initialStorage] = useState(() => loadInitialStoreForMode(scormActive));
  const [store, setStore] = useState<PersistedStoreV1>(() => initialStorage.store);
  const storeRef = useRef<PersistedStoreV1>(initialStorage.store);
  const [storageWarning, setStorageWarning] = useState<string | null>(
    () => initialStorage.warning
  );
  const [quarantinedRaw, setQuarantinedRaw] = useState<string | null>(
    () => initialStorage.quarantinedRaw
  );

  const [crmTab, setCrmTab] = useState<CrmTabId>('factFind');
  const [visitedCrmTabs, setVisitedCrmTabs] = useState<Set<CrmTabId>>(() => new Set(['factFind']));
  const [confirmingUnvisitedTabs, setConfirmingUnvisitedTabs] = useState(false);
  const [mobilePane, setMobilePane] = useState<'crm' | 'soa'>('soa');
  const [toolkitOpen, setToolkitOpen] = useState(false);
  const [caseBriefOpen, setCaseBriefOpen] = useState(false);
  const [confirmingZeroSubmit, setConfirmingZeroSubmit] = useState(false);
  const [studyModeRevealed, setStudyModeRevealed] = useState(false);
  const [draftSaveStatus, setDraftSaveStatus] = useState<'idle' | 'saved' | 'error'>('idle');
  const draftTimerRef = useRef<number | null>(null);
  const flushOpenDrawerRef = useRef<(() => boolean) | null>(null);
  const submitAlertRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (draftTimerRef.current !== null) {
        window.clearTimeout(draftTimerRef.current);
      }
    };
  }, []);

  // Initialize SCORM 1.2 session once on mount & finish idempotently on pagehide/beforeunload
  useEffect(() => {
    if (!scormActive) return;
    scormSession.initialize();

    const handleSessionEnd = () => {
      scormSession.finish();
    };
    window.addEventListener('pagehide', handleSessionEnd);
    window.addEventListener('beforeunload', handleSessionEnd);

    return () => {
      window.removeEventListener('pagehide', handleSessionEnd);
      window.removeEventListener('beforeunload', handleSessionEnd);
    };
  }, [scormActive, scormSession]);

  // Load manifest.json and hydrate SCORM suspend_data strictly in isolation
  const loadManifestData = useCallback(async () => {
    setManifestLoading(true);
    setManifestError(null);
    try {
      const loaded = await fetchManifest();
      setManifest(loaded);

      if (scormActive) {
        const fromScorm = scormSession.readSuspendData(loaded.canonicalFlawCategories);
        const hydrated = hydrateScormStore(fromScorm);
        storeRef.current = hydrated;
        setStore(hydrated);
      }
    } catch (err) {
      setManifestError(
        err instanceof Error ? err.message : 'Unable to load the practice scenario list.'
      );
    } finally {
      setManifestLoading(false);
    }
  }, [scormActive, scormSession]);

  useEffect(() => {
    void loadManifestData();
  }, [loadManifestData]);

  // Keep browser Back/Forward navigation synced with ?scenario= unless single-activity SCORM locked
  useEffect(() => {
    const onPopState = () => {
      if (singleActivityLocked) {
        setScenarioParam(initialScenarioParam);
        setConfirmingZeroSubmit(false);
        return;
      }
      setScenarioParam(parseScenarioIdFromSearch(window.location.search));
      setConfirmingZeroSubmit(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [singleActivityLocked, initialScenarioParam]);

  // Cross-tab localStorage sync guard (standalone mode only)
  useEffect(() => {
    if (scormActive) return;
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        const reloaded = loadPersistedStore();
        storeRef.current = reloaded.store;
        setStore(reloaded.store);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [scormActive]);

  const route = useMemo(() => {
    if (!manifest) return null;
    return resolveScenarioRoute(manifest, scenarioParam);
  }, [manifest, scenarioParam]);

  // Load active cartridge when route resolves to an active scenario
  const loadActiveCartridge = useCallback(async () => {
    if (!route || route.kind !== 'active') {
      setCartridge(null);
      setCartridgeError(null);
      setCartridgeLoading(false);
      return;
    }

    setCartridgeLoading(true);
    setCartridgeError(null);
    setConfirmingZeroSubmit(false);
    setConfirmingUnvisitedTabs(false);
    setStudyModeRevealed(false);
    setCaseBriefOpen(false);
    setDraftSaveStatus('idle');
    setCrmTab('factFind');
    setVisitedCrmTabs(new Set(['factFind']));

    try {
      const data = await fetchScenarioCartridge(route.entry);
      setCartridge(data);
    } catch (err) {
      setCartridge(null);
      setCartridgeError(
        err instanceof Error ? err.message : `Failed to load scenario "${route.entry.id}".`
      );
    } finally {
      setCartridgeLoading(false);
    }
  }, [route]);

  useEffect(() => {
    void loadActiveCartridge();
  }, [loadActiveCartridge]);

  const activeScenarioId = route?.kind === 'active' ? route.entry.id : null;
  const activeRecord = activeScenarioId ? store.scenarios[activeScenarioId] : undefined;
  const isSubmitted = Boolean(activeRecord?.isSubmittedView);

  const clearedClauses = useMemo(
    () => new Set(activeRecord?.clearedClauseIds ?? []),
    [activeRecord?.clearedClauseIds]
  );

  const activeFlags: LearnerFlagsMap = useMemo(() => {
    if (!activeRecord) return {};
    return activeRecord.isSubmittedView
      ? activeRecord.lastSubmittedFlags
      : activeRecord.inProgressFlags;
  }, [activeRecord]);

  const scoringResult = useMemo(() => {
    if (!cartridge || !isSubmitted) return null;
    return evaluateAttempt(cartridge, activeFlags);
  }, [cartridge, isSubmitted, activeFlags]);

  const feedbackVisibility = useMemo(() => {
    if (!scoringResult) return null;
    return resolveFeedbackVisibility({
      feedbackMode,
      scoringResult,
      scenarioRecord: activeRecord,
      studyModeRevealed,
    });
  }, [feedbackMode, scoringResult, activeRecord, studyModeRevealed]);

  // Conditional beforeunload guard when learner has active unsubmitted flags or cleared marks in standalone mode
  useEffect(() => {
    const hasUnsavedWork =
      Boolean(activeScenarioId) &&
      !isSubmitted &&
      (Object.keys(activeFlags).length > 0 || clearedClauses.size > 0) &&
      !scormActive;
    if (!hasUnsavedWork) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [activeScenarioId, isSubmitted, activeFlags, clearedClauses, scormActive]);

  // Ensure shared submission confirmation banners scroll into view and receive focus on mobile or scrolled views
  useEffect(() => {
    if (!confirmingZeroSubmit && !confirmingUnvisitedTabs) return;
    submitAlertRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    submitAlertRef.current?.focus({ preventScroll: true });
  }, [confirmingZeroSubmit, confirmingUnvisitedTabs]);

  const flashDraftStatus = useCallback((status: 'saved' | 'error') => {
    setDraftSaveStatus(status);
    if (draftTimerRef.current !== null) {
      window.clearTimeout(draftTimerRef.current);
    }
    draftTimerRef.current = window.setTimeout(() => {
      setDraftSaveStatus('idle');
      draftTimerRef.current = null;
    }, 3000);
  }, []);

  const persistStoreUpdate = useCallback(
    (
      updater: (prev: PersistedStoreV1) => PersistedStoreV1,
      options?: { commitScormDraftForScenarioId?: string; flashStandaloneSave?: boolean }
    ) => {
      const next = updater(storeRef.current);
      storeRef.current = next;
      setStore(next);

      const res = saveStoreForMode(next, scormActive);
      if (!scormActive) {
        if (!res.ok && res.error) {
          setStorageWarning(res.error);
        } else if (options?.commitScormDraftForScenarioId || options?.flashStandaloneSave) {
          flashDraftStatus('saved');
        }
        return;
      }

      if (options?.commitScormDraftForScenarioId && manifest) {
        const report = scormSession.saveDraft({
          store: next,
          canonicalCategories: manifest.canonicalFlawCategories,
          scenarioId: options.commitScormDraftForScenarioId,
        });
        flashDraftStatus(report.committed ? 'saved' : 'error');
      }
    },
    [scormActive, manifest, scormSession, flashDraftStatus]
  );

  const navigateToScenario = useCallback(
    (id: string | null) => {
      if (singleActivityLocked && id !== initialScenarioParam) {
        return;
      }
      const url = new URL(window.location.href);
      if (id) {
        url.searchParams.set('scenario', id);
      } else {
        url.searchParams.delete('scenario');
      }
      window.history.pushState({}, '', url.toString());
      setScenarioParam(id);
      setConfirmingZeroSubmit(false);
    },
    [singleActivityLocked, initialScenarioParam]
  );

  const handleSelectCrmTab = useCallback((tab: CrmTabId) => {
    setCrmTab(tab);
    setConfirmingUnvisitedTabs(false);
    setVisitedCrmTabs((prev) => {
      if (prev.has(tab)) return prev;
      const next = new Set(prev);
      next.add(tab);
      return next;
    });
  }, []);

  const handleSaveFlag = useCallback(
    (clauseId: string, category: string, note: string) => {
      if (!activeScenarioId) return;
      setConfirmingZeroSubmit(false);
      setConfirmingUnvisitedTabs(false);
      persistStoreUpdate(
        (prev) => {
          const existing = prev.scenarios[activeScenarioId] ?? createDefaultScenarioRecord(activeScenarioId);
          const nextCleared = (existing.clearedClauseIds ?? []).filter((id) => id !== clauseId);
          return {
            ...prev,
            scenarios: {
              ...prev.scenarios,
              [activeScenarioId]: {
                ...existing,
                isSubmittedView: false,
                clearedClauseIds: nextCleared,
                inProgressFlags: {
                  ...existing.inProgressFlags,
                  [clauseId]: { clauseId, category, note },
                },
              },
            },
          };
        },
        { commitScormDraftForScenarioId: activeScenarioId, flashStandaloneSave: true }
      );
    },
    [activeScenarioId, persistStoreUpdate]
  );

  const handleRemoveFlag = useCallback(
    (clauseId: string, markCleared = false) => {
      if (!activeScenarioId) return;
      const hadExistingFlag = Boolean(
        storeRef.current.scenarios[activeScenarioId]?.inProgressFlags[clauseId]
      );
      persistStoreUpdate(
        (prev) => {
          const existing = prev.scenarios[activeScenarioId] ?? createDefaultScenarioRecord(activeScenarioId);
          const nextFlags = { ...existing.inProgressFlags };
          delete nextFlags[clauseId];
          const prevCleared = existing.clearedClauseIds ?? [];
          const nextCleared = markCleared
            ? prevCleared.includes(clauseId)
              ? prevCleared
              : [...prevCleared, clauseId]
            : prevCleared.filter((id) => id !== clauseId);
          return {
            ...prev,
            scenarios: {
              ...prev.scenarios,
              [activeScenarioId]: {
                ...existing,
                inProgressFlags: nextFlags,
                clearedClauseIds: nextCleared,
              },
            },
          };
        },
        {
          // Only commit & flash SCORM draft save when an actual SCORM-persisted flag was removed;
          // standalone mode persists clearedClauseIds in localStorage and confirms the save.
          commitScormDraftForScenarioId: hadExistingFlag ? activeScenarioId : undefined,
          flashStandaloneSave: true,
        }
      );
    },
    [activeScenarioId, persistStoreUpdate]
  );

  const executeSubmission = useCallback(() => {
    if (!cartridge || !manifest || !activeScenarioId) return;
    setConfirmingZeroSubmit(false);
    setConfirmingUnvisitedTabs(false);
    setStudyModeRevealed(false);
    setDraftSaveStatus('idle');

    const prevStore = storeRef.current;
    const submittedFlags = prevStore.scenarios[activeScenarioId]?.inProgressFlags ?? {};
    const result = evaluateAttempt(cartridge, submittedFlags);

    const nextRecord = recordSubmittedAttempt(
      prevStore.scenarios[activeScenarioId],
      result,
      submittedFlags
    );
    const nextStore: PersistedStoreV1 = {
      ...prevStore,
      updatedAt: new Date().toISOString(),
      scenarios: {
        ...prevStore.scenarios,
        [activeScenarioId]: nextRecord,
      },
    };

    storeRef.current = nextStore;
    setStore(nextStore);

    const saveRes = saveStoreForMode(nextStore, scormActive);
    if (!scormActive && !saveRes.ok && saveRes.error) {
      setStorageWarning(saveRes.error);
    }

    if (scormActive) {
      scormSession.reportSubmission({
        store: nextStore,
        canonicalCategories: manifest.canonicalFlawCategories,
        scenarioId: activeScenarioId,
        currentResult: result,
      });
    }
  }, [cartridge, manifest, activeScenarioId, scormActive, scormSession]);

  const unvisitedCrmTabs = useMemo(() => {
    const labels: Array<{ id: CrmTabId; label: string }> = [
      { id: 'factFind', label: 'Fact Find' },
      { id: 'modellingFigures', label: 'Modelling Figures' },
      { id: 'adviserBriefAndFileNotes', label: 'Adviser Brief & File Notes' },
    ];
    return labels.filter((t) => !visitedCrmTabs.has(t.id)).map((t) => t.label);
  }, [visitedCrmTabs]);

  const handleRequestSubmit = useCallback(() => {
    if (flushOpenDrawerRef.current) {
      const okToProceed = flushOpenDrawerRef.current();
      if (!okToProceed) {
        setMobilePane('soa');
        return;
      }
    }
    const latestFlags = activeScenarioId
      ? (storeRef.current.scenarios[activeScenarioId]?.inProgressFlags ?? {})
      : activeFlags;
    const count = Object.keys(latestFlags).length;
    if (count === 0) {
      setConfirmingUnvisitedTabs(false);
      setConfirmingZeroSubmit(true);
      return;
    }
    if (unvisitedCrmTabs.length > 0) {
      setConfirmingZeroSubmit(false);
      setConfirmingUnvisitedTabs(true);
      return;
    }
    executeSubmission();
  }, [activeScenarioId, activeFlags, unvisitedCrmTabs, executeSubmission]);

  const handleRetryScenario = useCallback(
    (preserveFlags = false) => {
      if (!activeScenarioId) return;
      setConfirmingZeroSubmit(false);
      setConfirmingUnvisitedTabs(false);
      setStudyModeRevealed(false);
      persistStoreUpdate(
        (prev) => ({
          ...prev,
          scenarios: {
            ...prev.scenarios,
            [activeScenarioId]: resetScenarioForRetry(
              prev.scenarios[activeScenarioId],
              activeScenarioId,
              { preserveLastSubmittedFlags: preserveFlags }
            ),
          },
        }),
        { commitScormDraftForScenarioId: activeScenarioId, flashStandaloneSave: true }
      );
    },
    [activeScenarioId, persistStoreUpdate]
  );

  const handleExportBackup = useCallback(() => {
    const json = exportStoreBackupJson(store);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`plancheck-progress-backup-${stamp}.json`, json);
  }, [store]);

  const handleImportBackup = useCallback(
    (rawJson: string) => {
      if (scormActive) {
        return { ok: false, error: 'Backup import is disabled in LMS SCORM mode.' };
      }
      const res = importStoreBackupJson(rawJson);
      if (res.ok) {
        storeRef.current = res.store;
        setStore(res.store);
        setStorageWarning(null);
        return { ok: true };
      }
      return { ok: false, error: res.error };
    },
    [scormActive]
  );

  const handleResetAllProgress = useCallback(() => {
    if (scormActive) return;
    const wiped = wipePersistedStore();
    storeRef.current = wiped;
    setStore(wiped);
    setQuarantinedRaw(null);
    setStorageWarning(null);
  }, [scormActive]);

  const handleDownloadQuarantine = useCallback(() => {
    if (!quarantinedRaw) return;
    downloadTextFile('plancheck-quarantined-storage.txt', quarantinedRaw, 'text/plain');
  }, [quarantinedRaw]);

  const handleDismissQuarantine = useCallback(() => {
    clearQuarantineBlob();
    setQuarantinedRaw(null);
    setStorageWarning(null);
  }, []);

  const reviewedCount = useMemo(() => {
    if (!cartridge) return 0;
    let count = 0;
    for (const clause of cartridge.draftClauses) {
      if (activeFlags[clause.id] || clearedClauses.has(clause.id)) {
        count += 1;
      }
    }
    return count;
  }, [cartridge, activeFlags, clearedClauses]);

  const disclaimerText = cartridge?.meta.disclaimer ?? DEFAULT_HUB_DISCLAIMER;
  const topBarMode: 'hub' | 'workspace' | 'notice' =
    route?.kind === 'hub'
      ? 'hub'
      : route?.kind === 'active' && cartridge
        ? 'workspace'
        : 'notice';

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-sim-canvas text-sim-ink">
      <DisclaimerBanner text={disclaimerText} />

      <TopBar
        mode={topBarMode}
        scenarioTitle={cartridge?.meta.title}
        flaggedCount={Object.keys(activeFlags).length}
        totalClauses={cartridge?.draftClauses.length}
        isSubmitted={isSubmitted}
        lastAttemptPassed={Boolean(scoringResult?.passed)}
        hideHubNav={singleActivityLocked}
        caseBriefOpen={caseBriefOpen}
        onToggleCaseBrief={() => setCaseBriefOpen((prev) => !prev)}
        onNavigateHub={() => navigateToScenario(null)}
        onOpenToolkit={() => setToolkitOpen(true)}
        onRequestSubmit={handleRequestSubmit}
        onRetry={handleRetryScenario}
      />

      {/* Shared Inline Submission Confirmation Banners (visible from CRM, SOA, and narrow screens) */}
      {topBarMode === 'workspace' && !isSubmitted && (confirmingZeroSubmit || confirmingUnvisitedTabs) ? (
        <div ref={submitAlertRef} tabIndex={-1} className="shrink-0 focus:outline-none">
          {confirmingZeroSubmit ? (
            <div
              role="alert"
              className="sim-banner-enter bg-amber-50 border-b border-amber-200 px-4 lg:px-6 py-3"
            >
              <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2 text-xs text-amber-900">
                  <AlertTriangle
                    className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    You have flagged <strong>0 clauses</strong>. Submitting now will score 0%.
                    Continue?
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={executeSubmission}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-sim-primary hover:bg-sim-accent active:scale-[0.985] rounded transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-2"
                  >
                    Confirm Submit
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingZeroSubmit(false)}
                    className="px-3 py-1.5 text-xs font-medium text-sim-ink bg-white border border-sim-ink/40 hover:bg-sim-hover-tint hover:border-sim-accent hover:text-sim-primary rounded transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-2"
                  >
                    Keep Reviewing
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {confirmingUnvisitedTabs && unvisitedCrmTabs.length > 0 ? (
            <div
              role="alert"
              className="sim-banner-enter bg-amber-50 border-b border-amber-200 px-4 lg:px-6 py-3"
            >
              <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2 text-xs text-amber-900">
                  <AlertTriangle
                    className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    You haven&apos;t checked <strong>{unvisitedCrmTabs.join(' or ')}</strong>{' '}
                    yet—key numbers and file notes live there. Submit anyway?
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={executeSubmission}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-sim-primary hover:bg-sim-accent active:scale-[0.985] rounded transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-2"
                  >
                    Submit Anyway
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingUnvisitedTabs(false)}
                    className="px-3 py-1.5 text-xs font-medium text-sim-ink bg-white border border-sim-ink/40 hover:bg-sim-hover-tint hover:border-sim-accent hover:text-sim-primary rounded transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-2"
                  >
                    Keep Reviewing
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {topBarMode === 'workspace' && cartridge ? (
        <div
          data-open={caseBriefOpen}
          aria-hidden={!caseBriefOpen}
          inert={!caseBriefOpen || undefined}
          className="sim-collapse shrink-0"
        >
          <div className="sim-collapse-inner">
            <div className="bg-sim-hover-tint border-b border-sim-accent/30 px-4 lg:px-6 py-3">
              <div className="max-w-[1600px] mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 text-xs text-sim-ink">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sim-primary">
                      {cartridge.meta.difficulty}
                    </span>
                    <span className="text-sim-muted">·</span>
                    <span className="text-sim-muted">{cartridge.meta.targetExperience}</span>
                    <span className="text-sim-muted">·</span>
                    <span className="font-medium text-sim-ink">
                      Advice Areas: {cartridge.meta.domains.join(' · ')}
                    </span>
                  </div>
                  <p className="text-sim-ink">
                    <strong>Mastery Target:</strong> Score {cartridge.scoringRules.passThresholdPct}%+
                    and catch at least {cartridge.scoringRules.minFlawsRequiredToPass} of{' '}
                    {cartridge.draftClauses.filter((c) => c.isFlaw).length} hidden compliance issues.{' '}
                    <span className="text-sim-muted">
                      (+{cartridge.scoringRules.truePositiveExactMatchPoints} exact category, +
                      {cartridge.scoringRules.truePositiveWrongCategoryPoints} wrong category, -
                      {cartridge.scoringRules.falsePositiveDeduction} incorrect flag on a compliant
                      clause)
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCaseBriefOpen(false)}
                  className="self-start lg:self-center text-xs font-semibold text-sim-primary hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  Hide Case Brief
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Loading Manifest State */}
      {manifestLoading ? (
        <main className="flex-1 flex items-center justify-center p-8">
          <div className="max-w-md w-full bg-white border border-sim-border rounded-lg p-6 space-y-3">
            <div className="h-5 w-48 bg-slate-200 rounded animate-pulse" />
            <div className="h-3.5 w-full bg-slate-100 rounded animate-pulse" />
            <div className="h-3.5 w-3/4 bg-slate-100 rounded animate-pulse" />
            <p className="text-xs text-sim-muted pt-1">Loading practice scenarios...</p>
          </div>
        </main>
      ) : manifestError || !manifest ? (
        <RouteNotice
          kind="error"
          errorMessage={manifestError ?? 'Unable to initialize the practice scenario list.'}
          hideReturnHub={singleActivityLocked}
          onReturnHub={() => navigateToScenario(null)}
          onRetryLoad={() => void loadManifestData()}
        />
      ) : route?.kind === 'hub' ? (
        <div className="flex-1 overflow-y-auto flex flex-col">
          <ScenarioHub
            manifest={manifest}
            store={store}
            scormActive={scormActive}
            storageWarning={storageWarning}
            quarantinedRaw={quarantinedRaw}
            onLaunchScenario={(id) => navigateToScenario(id)}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onResetAllProgress={handleResetAllProgress}
            onDownloadQuarantine={handleDownloadQuarantine}
            onDismissQuarantine={handleDismissQuarantine}
          />
        </div>
      ) : route?.kind === 'archived' ? (
        <RouteNotice
          kind="archived"
          entry={route.entry}
          hideReturnHub={singleActivityLocked}
          onReturnHub={() => navigateToScenario(null)}
        />
      ) : route?.kind === 'coming_soon' ? (
        <RouteNotice
          kind="coming_soon"
          entry={route.entry}
          hideReturnHub={singleActivityLocked}
          onReturnHub={() => navigateToScenario(null)}
        />
      ) : route?.kind === 'invalid' ? (
        <RouteNotice
          kind="invalid"
          requestedId={route.requestedId}
          hideReturnHub={singleActivityLocked}
          onReturnHub={() => navigateToScenario(null)}
        />
      ) : cartridgeLoading ? (
        <main className="flex-1 flex items-center justify-center p-8">
          <div className="max-w-lg w-full bg-white border border-sim-border rounded-lg p-6 space-y-3">
            <div className="h-5 w-64 bg-slate-200 rounded animate-pulse" />
            <div className="h-3.5 w-full bg-slate-100 rounded animate-pulse" />
            <div className="h-3.5 w-5/6 bg-slate-100 rounded animate-pulse" />
            <p className="text-xs text-sim-muted pt-1">Loading client CRM and draft SOA...</p>
          </div>
        </main>
      ) : cartridgeError || !cartridge ? (
        <RouteNotice
          kind="error"
          errorMessage={cartridgeError ?? 'This practice scenario could not be loaded.'}
          hideReturnHub={singleActivityLocked}
          onReturnHub={() => navigateToScenario(null)}
          onRetryLoad={() => void loadActiveCartridge()}
        />
      ) : (
        <main className="flex-1 flex flex-col min-h-0">
          {/* Sticky Narrow-Viewport Pane Switcher (< 1024px) */}
          <div className="lg:hidden sticky top-0 z-20 bg-sim-canvas border-b border-sim-border px-4 py-2 flex items-center gap-2 shrink-0 shadow-xs">
            <button
              type="button"
              aria-pressed={mobilePane === 'crm'}
              onClick={() => setMobilePane('crm')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sim-accent ${
                mobilePane === 'crm'
                  ? 'bg-sim-accent text-white shadow-xs'
                  : 'bg-white border border-sim-border text-sim-ink hover:bg-sim-hover-tint hover:text-sim-accent'
              }`}
            >
              Client CRM (3 Tabs)
            </button>
            <button
              type="button"
              aria-pressed={mobilePane === 'soa'}
              onClick={() => setMobilePane('soa')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded transition-all duration-150 cursor-pointer tabular-nums focus-visible:outline-2 focus-visible:outline-sim-accent ${
                mobilePane === 'soa'
                  ? 'bg-sim-accent text-white shadow-xs'
                  : 'bg-white border border-sim-border text-sim-ink hover:bg-sim-hover-tint hover:text-sim-accent'
              }`}
            >
              Draft SOA ({Object.keys(activeFlags).length} Flagged)
            </button>
          </div>

          {/* Split-Screen Desktop Workspace (1366x768 & 1440px+ optimised) */}
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
            <div
              className={`lg:col-span-6 min-h-0 flex flex-col ${
                mobilePane === 'crm' ? 'flex' : 'hidden lg:flex'
              }`}
            >
              <CrmPane
                cartridge={cartridge}
                activeTab={crmTab}
                visitedTabs={visitedCrmTabs}
                onSelectTab={handleSelectCrmTab}
                revealAuditFlags={Boolean(isSubmitted && feedbackVisibility?.fullRevealUnlocked)}
              />
            </div>

            <div
              className={`lg:col-span-6 min-h-0 flex flex-col ${
                mobilePane === 'soa' ? 'flex' : 'hidden lg:flex'
              }`}
            >
              <SoaPane
                key={`${cartridge.meta.id}-${isSubmitted ? 'submitted' : 'active'}-${activeRecord?.attemptCount ?? 0}`}
                cartridge={cartridge}
                flags={activeFlags}
                clearedClauses={clearedClauses}
                reviewedCount={reviewedCount}
                draftSaveStatus={draftSaveStatus}
                isSubmitted={isSubmitted}
                scoringResult={scoringResult}
                feedbackVisibility={feedbackVisibility}
                scenarioRecord={activeRecord}
                scormActive={scormActive}
                flushOpenDrawerRef={flushOpenDrawerRef}
                onRequestSubmit={handleRequestSubmit}
                onOpenToolkit={() => setToolkitOpen(true)}
                onSaveFlag={handleSaveFlag}
                onRemoveFlag={handleRemoveFlag}
                onRetry={handleRetryScenario}
                onUnlockStudyMode={() => setStudyModeRevealed(true)}
              />
            </div>
          </div>
        </main>
      )}

      <ToolkitModal open={toolkitOpen} onClose={() => setToolkitOpen(false)} />
    </div>
  );
}
