import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import {
  isScormSingleActivityLocked,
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
  'SYNTHETIC TRAINING SIMULATOR ONLY: All client profiles, practices, and financial figures are 100% fictional and designed strictly for Australian paraplanning pre-vet QA training. Nothing in this application constitutes personal or general financial product advice.';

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
  const [mobilePane, setMobilePane] = useState<'crm' | 'soa'>('soa');
  const [toolkitOpen, setToolkitOpen] = useState(false);
  const [confirmingZeroSubmit, setConfirmingZeroSubmit] = useState(false);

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
        err instanceof Error ? err.message : 'Unable to load scenarios/manifest.json.'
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
    setCrmTab('factFind');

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

  // Conditional beforeunload guard only when learner has active unsubmitted flags in standalone mode
  useEffect(() => {
    const hasUnsavedWork =
      Boolean(activeScenarioId) && !isSubmitted && Object.keys(activeFlags).length > 0 && !scormActive;
    if (!hasUnsavedWork) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [activeScenarioId, isSubmitted, activeFlags, scormActive]);

  const persistStoreUpdate = useCallback(
    (updater: (prev: PersistedStoreV1) => PersistedStoreV1) => {
      const next = updater(storeRef.current);
      storeRef.current = next;
      setStore(next);

      const res = saveStoreForMode(next, scormActive);
      if (!scormActive && !res.ok && res.error) {
        setStorageWarning(res.error);
      }
    },
    [scormActive]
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

  const handleSaveFlag = useCallback(
    (clauseId: string, category: string, note: string) => {
      if (!activeScenarioId) return;
      setConfirmingZeroSubmit(false);
      persistStoreUpdate((prev) => {
        const existing = prev.scenarios[activeScenarioId] ?? createDefaultScenarioRecord(activeScenarioId);
        return {
          ...prev,
          scenarios: {
            ...prev.scenarios,
            [activeScenarioId]: {
              ...existing,
              isSubmittedView: false,
              inProgressFlags: {
                ...existing.inProgressFlags,
                [clauseId]: { clauseId, category, note },
              },
            },
          },
        };
      });
    },
    [activeScenarioId, persistStoreUpdate]
  );

  const handleRemoveFlag = useCallback(
    (clauseId: string) => {
      if (!activeScenarioId) return;
      persistStoreUpdate((prev) => {
        const existing = prev.scenarios[activeScenarioId] ?? createDefaultScenarioRecord(activeScenarioId);
        const nextFlags = { ...existing.inProgressFlags };
        delete nextFlags[clauseId];
        return {
          ...prev,
          scenarios: {
            ...prev.scenarios,
            [activeScenarioId]: {
              ...existing,
              inProgressFlags: nextFlags,
            },
          },
        };
      });
    },
    [activeScenarioId, persistStoreUpdate]
  );

  const executeSubmission = useCallback(() => {
    if (!cartridge || !manifest || !activeScenarioId) return;
    setConfirmingZeroSubmit(false);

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

  const handleRequestSubmit = useCallback(() => {
    const count = Object.keys(activeFlags).length;
    if (count === 0) {
      setConfirmingZeroSubmit(true);
      return;
    }
    executeSubmission();
  }, [activeFlags, executeSubmission]);

  const handleRetryScenario = useCallback(() => {
    if (!activeScenarioId) return;
    setConfirmingZeroSubmit(false);
    persistStoreUpdate((prev) => ({
      ...prev,
      scenarios: {
        ...prev.scenarios,
        [activeScenarioId]: resetScenarioForRetry(
          prev.scenarios[activeScenarioId],
          activeScenarioId
        ),
      },
    }));
  }, [activeScenarioId, persistStoreUpdate]);

  const handleExportBackup = useCallback(() => {
    const json = exportStoreBackupJson(store);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`prevet-qa-progress-backup-${stamp}.json`, json);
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
    downloadTextFile('prevet-qa-quarantined-storage.txt', quarantinedRaw, 'text/plain');
  }, [quarantinedRaw]);

  const handleDismissQuarantine = useCallback(() => {
    clearQuarantineBlob();
    setQuarantinedRaw(null);
    setStorageWarning(null);
  }, []);

  const disclaimerText = cartridge?.meta.disclaimer ?? DEFAULT_HUB_DISCLAIMER;
  const topBarMode: 'hub' | 'workspace' | 'notice' =
    route?.kind === 'hub'
      ? 'hub'
      : route?.kind === 'active' && cartridge
        ? 'workspace'
        : 'notice';

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#F7F9FC] text-[#00263E]">
      <DisclaimerBanner text={disclaimerText} />

      <TopBar
        mode={topBarMode}
        scenarioTitle={cartridge?.meta.title}
        flaggedCount={Object.keys(activeFlags).length}
        totalClauses={cartridge?.draftClauses.length}
        isSubmitted={isSubmitted}
        hideHubNav={singleActivityLocked}
        onNavigateHub={() => navigateToScenario(null)}
        onOpenToolkit={() => setToolkitOpen(true)}
        onRequestSubmit={handleRequestSubmit}
        onRetry={handleRetryScenario}
      />

      {/* Loading Manifest State */}
      {manifestLoading ? (
        <main className="flex-1 flex items-center justify-center p-8">
          <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-lg p-6 space-y-3">
            <div className="h-5 w-48 bg-slate-200 rounded animate-pulse" />
            <div className="h-3.5 w-full bg-slate-100 rounded animate-pulse" />
            <div className="h-3.5 w-3/4 bg-slate-100 rounded animate-pulse" />
            <p className="text-xs text-[#5C5959] pt-1">Loading scenario manifest...</p>
          </div>
        </main>
      ) : manifestError || !manifest ? (
        <RouteNotice
          kind="error"
          errorMessage={manifestError ?? 'Unable to initialize scenario manifest.'}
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
          <div className="max-w-lg w-full bg-white border border-[#E2E8F0] rounded-lg p-6 space-y-3">
            <div className="h-5 w-64 bg-slate-200 rounded animate-pulse" />
            <div className="h-3.5 w-full bg-slate-100 rounded animate-pulse" />
            <div className="h-3.5 w-5/6 bg-slate-100 rounded animate-pulse" />
            <p className="text-xs text-[#5C5959] pt-1">Loading client CRM and draft SOA...</p>
          </div>
        </main>
      ) : cartridgeError || !cartridge ? (
        <RouteNotice
          kind="error"
          errorMessage={cartridgeError ?? 'Scenario cartridge failed validation.'}
          hideReturnHub={singleActivityLocked}
          onReturnHub={() => navigateToScenario(null)}
          onRetryLoad={() => void loadActiveCartridge()}
        />
      ) : (
        <main className="flex-1 flex flex-col min-h-0">
          {/* Narrow-Viewport Pane Switcher (< 1024px) */}
          <div className="lg:hidden bg-[#F7F9FC] border-b border-[#E2E8F0] px-4 py-2 flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobilePane('crm')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#157AC0] ${
                mobilePane === 'crm'
                  ? 'bg-[#157AC0] text-white shadow-xs'
                  : 'bg-white border border-[#E2E8F0] text-[#00263E] hover:bg-[#EEF5FB] hover:text-[#157AC0]'
              }`}
            >
              Client CRM (3 Tabs)
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('soa')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded transition-all duration-150 cursor-pointer tabular-nums focus-visible:outline-2 focus-visible:outline-[#157AC0] ${
                mobilePane === 'soa'
                  ? 'bg-[#157AC0] text-white shadow-xs'
                  : 'bg-white border border-[#E2E8F0] text-[#00263E] hover:bg-[#EEF5FB] hover:text-[#157AC0]'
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
                onSelectTab={setCrmTab}
                isSubmitted={isSubmitted}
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
                isSubmitted={isSubmitted}
                scoringResult={scoringResult}
                scenarioRecord={activeRecord}
                scormActive={scormActive}
                confirmingZeroSubmit={confirmingZeroSubmit}
                onCancelZeroSubmit={() => setConfirmingZeroSubmit(false)}
                onConfirmZeroSubmit={executeSubmission}
                onRequestSubmit={handleRequestSubmit}
                onSaveFlag={handleSaveFlag}
                onRemoveFlag={handleRemoveFlag}
                onRetry={handleRetryScenario}
              />
            </div>
          </div>
        </main>
      )}

      <ToolkitModal open={toolkitOpen} onClose={() => setToolkitOpen(false)} />
    </div>
  );
}
