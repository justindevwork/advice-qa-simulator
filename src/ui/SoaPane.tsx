import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCopy,
  Eye,
  Flag,
  Lightbulb,
  RotateCcw,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import {
  getClauseRevealLevel,
  type FeedbackVisibility,
} from '../core/feedbackPolicy.ts';
import { formatQaReviewSummary } from '../core/summaryFormatter.ts';
import { CATEGORY_SCOPE_DESCRIPTIONS } from '../core/toolkitData.ts';
import {
  MAX_SCORM_NOTE_CHARS,
  type ClauseEvaluation,
  type DraftClause,
  type LearnerFlagsMap,
  type PersistedScenarioRecord,
  type ScenarioCartridge,
  type ScoringResult,
} from '../core/types.ts';

type ReviewFilter = 'all' | 'flaws' | 'flagged' | 'errors';

interface SoaPaneProps {
  cartridge: ScenarioCartridge;
  flags: LearnerFlagsMap;
  clearedClauses: Set<string>;
  reviewedCount: number;
  draftSaveStatus: 'idle' | 'saved' | 'error';
  isSubmitted: boolean;
  scoringResult: ScoringResult | null;
  feedbackVisibility: FeedbackVisibility | null;
  scenarioRecord: PersistedScenarioRecord | undefined;
  scormActive: boolean;
  flushOpenDrawerRef: MutableRefObject<(() => boolean) | null>;
  onRequestSubmit: () => void;
  onOpenToolkit: () => void;
  onSaveFlag: (clauseId: string, category: string, note: string) => void;
  onRemoveFlag: (clauseId: string, markCleared?: boolean) => void;
  onRetry: (preserveFlags?: boolean) => void;
  onUnlockStudyMode: () => void;
}

interface ClauseGroup {
  section: string;
  clauses: DraftClause[];
}

export function SoaPane({
  cartridge,
  flags,
  clearedClauses,
  reviewedCount,
  draftSaveStatus,
  isSubmitted,
  scoringResult,
  feedbackVisibility,
  scenarioRecord,
  scormActive,
  flushOpenDrawerRef,
  onRequestSubmit,
  onOpenToolkit,
  onSaveFlag,
  onRemoveFlag,
  onRetry,
  onUnlockStudyMode,
}: SoaPaneProps) {
  const [openClauseId, setOpenClauseId] = useState<string | null>(null);
  const [draftFlagged, setDraftFlagged] = useState(false);
  const [draftCategory, setDraftCategory] = useState('');
  const [draftNote, setDraftNote] = useState('');
  const [drawerValidationError, setDrawerValidationError] = useState<string | null>(null);
  const openDrawerRef = useRef<HTMLDivElement | null>(null);

  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'fallback'>('idle');
  const [fallbackSummaryText, setFallbackSummaryText] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const groups = useMemo<ClauseGroup[]>(() => {
    const out: ClauseGroup[] = [];
    for (const clause of cartridge.draftClauses) {
      const last = out[out.length - 1];
      if (last && last.section === clause.section) {
        last.clauses.push(clause);
      } else {
        out.push({ section: clause.section, clauses: [clause] });
      }
    }
    return out;
  }, [cartridge.draftClauses]);

  const evalById = useMemo(() => {
    const map = new Map<string, ClauseEvaluation>();
    if (scoringResult) {
      for (const ev of scoringResult.evaluations) {
        map.set(ev.clause.id, ev);
      }
    }
    return map;
  }, [scoringResult]);

  const flushOpenDrawer = useCallback((): boolean => {
    if (!openClauseId || isSubmitted) return true;
    const existing = flags[openClauseId];
    const existingFlagged = Boolean(existing);
    const existingCategory = existing?.category ?? '';
    const existingNote = (existing?.note ?? '').trim();
    const trimmedDraftNote = draftNote.trim();

    const isDirty =
      draftFlagged !== existingFlagged ||
      (draftFlagged && (draftCategory !== existingCategory || trimmedDraftNote !== existingNote));

    if (!isDirty) return true;

    if (draftFlagged && !draftCategory) {
      setDrawerValidationError(
        'Select a compliance category to save this flag, or click Cancel to discard your edits.'
      );
      openDrawerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return false;
    }

    if (draftFlagged && draftCategory) {
      onSaveFlag(openClauseId, draftCategory, trimmedDraftNote);
      setOpenClauseId(null);
      setDrawerValidationError(null);
      return true;
    }

    // Learner unchecked an existing saved flag without explicitly clicking Mark Cleared or Cancel
    setDrawerValidationError(
      'Click "Mark Cleared" to remove this flag, or click "Cancel" to keep your saved flag.'
    );
    openDrawerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    return false;
  }, [openClauseId, isSubmitted, flags, draftFlagged, draftCategory, draftNote, onSaveFlag]);

  useEffect(() => {
    flushOpenDrawerRef.current = flushOpenDrawer;
    return () => {
      flushOpenDrawerRef.current = null;
    };
  }, [flushOpenDrawerRef, flushOpenDrawer]);

  const openDrawerForClause = (clauseId: string) => {
    if (isSubmitted) return;
    if (openClauseId === clauseId) {
      if (!flushOpenDrawer()) return;
      setOpenClauseId(null);
      setDrawerValidationError(null);
      return;
    }
    if (openClauseId && !flushOpenDrawer()) {
      return;
    }
    const existing = flags[clauseId];
    setOpenClauseId(clauseId);
    setDraftFlagged(Boolean(existing));
    setDraftCategory(existing?.category ?? '');
    setDraftNote(existing?.note ?? '');
    setDrawerValidationError(null);
  };

  const handleSaveDrawer = (clauseId: string) => {
    if (!draftFlagged) {
      onRemoveFlag(clauseId, true);
      setOpenClauseId(null);
      setDrawerValidationError(null);
      return;
    }
    if (!draftCategory) {
      setDrawerValidationError('Select a compliance category before saving your flag.');
      return;
    }
    onSaveFlag(clauseId, draftCategory, draftNote.trim());
    setOpenClauseId(null);
    setDrawerValidationError(null);
  };

  const tryLegacyExecCommandCopy = (text: string): boolean => {
    if (typeof document === 'undefined' || !document.body) return false;
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    try {
      textarea.focus();
      textarea.select();
      textarea.setSelectionRange(0, text.length);
      return typeof document.execCommand === 'function' && document.execCommand('copy');
    } catch {
      return false;
    } finally {
      document.body.removeChild(textarea);
    }
  };

  const fullRevealUnlocked = feedbackVisibility?.fullRevealUnlocked ?? true;
  const hasModellingAuditFlags = useMemo(
    () => cartridge.crmTabs.modellingFigures.sections.some((s) => Boolean(s.highlightFlag)),
    [cartridge.crmTabs.modellingFigures.sections]
  );
  const activeReviewFilter: ReviewFilter =
    !fullRevealUnlocked && reviewFilter === 'flaws' ? 'all' : reviewFilter;

  const handleCopySummary = async () => {
    if (!scoringResult) return;
    const text = formatQaReviewSummary(cartridge, scoringResult, {
      fullRevealUnlocked,
    });
    let copied = false;

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      // Fall through to execCommand('copy') for iframe-restricted Moodle sessions
    }

    if (!copied) {
      copied = tryLegacyExecCommandCopy(text);
    }

    if (copied) {
      setCopyStatus('copied');
      setFallbackSummaryText(null);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopyStatus('idle');
        copyTimerRef.current = null;
      }, 2500);
      return;
    }

    setFallbackSummaryText(text);
    setCopyStatus('fallback');
  };

  const flaggedCount = Object.keys(flags).length;

  const matchesReviewFilter = (ev: ClauseEvaluation | undefined): boolean => {
    if (!isSubmitted || !ev) return true;
    switch (activeReviewFilter) {
      case 'all':
        return true;
      case 'flaws':
        return fullRevealUnlocked ? ev.clause.isFlaw : true;
      case 'flagged':
        return ev.flagged;
      case 'errors':
        return fullRevealUnlocked
          ? ev.outcome === 'missed_flaw' ||
              ev.outcome === 'false_positive' ||
              ev.outcome === 'imprecise_category'
          : ev.outcome === 'false_positive' || ev.outcome === 'imprecise_category';
    }
  };

  return (
    <section
      aria-label="Draft Statement of Advice Review"
      className="flex flex-col h-full bg-white min-h-0"
    >
      {/* SOA Document Pane Header */}
      <div className="bg-white border-b border-sim-border px-5 py-3 shrink-0 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-sim-primary">
            {isSubmitted ? 'QA Review Results' : 'Draft Statement of Advice'}
          </h2>
          <p className="text-xs text-sim-muted mt-0.5">
            {isSubmitted
              ? 'Review each clause outcome, audit rationale, and required remediation below.'
              : 'Click any clause below to review or flag a compliance issue.'}
          </p>
        </div>
        {!isSubmitted ? (
          <div className="flex items-center gap-2.5 shrink-0">
            {draftSaveStatus === 'saved' ? (
              <span
                role="status"
                className="sim-status-ack inline-flex items-center gap-1 text-xs font-medium text-[#15803D] whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Draft saved
              </span>
            ) : draftSaveStatus === 'error' ? (
              <span
                role="status"
                className="sim-status-ack inline-flex items-center gap-1 text-xs font-medium text-[#B45309] whitespace-nowrap"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Draft not synced
              </span>
            ) : null}
            <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium text-sim-muted bg-sim-canvas border border-sim-border rounded tabular-nums whitespace-nowrap">
              Reviewed: {reviewedCount}/{cartridge.draftClauses.length}
            </span>
          </div>
        ) : null}
      </div>

      {/* Scrollable Document / Review Area */}
      <div className="flex-1 overflow-y-auto px-5 lg:px-7 py-5 min-h-0">
        <div className="max-w-[74ch] mx-auto space-y-6">
          {/* Post-Submission Summary Panel */}
          {isSubmitted && scoringResult ? (
            <div className="sim-results-enter bg-sim-canvas border border-sim-border rounded-lg p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {scoringResult.passed ? (
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D]">
                        <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                        PASSED — Pre-Vet Mastery Achieved
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#B91C1C]">
                        <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                        NOT YET PASSED — Remediation Required
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-sim-muted tabular-nums">
                    To pass, score at least {scoringResult.passThresholdPct}% and identify at least{' '}
                    {scoringResult.minFlawsRequiredToPass} of {scoringResult.totalFlaws} compliance
                    issues.
                    {scenarioRecord?.bestScore !== null && scenarioRecord?.bestScore !== undefined
                      ? ` Your best score: ${scenarioRecord.bestScore}%${
                          scenarioRecord.everPassed ? ' (Passed)' : ''
                        }.`
                      : ''}
                    {scormActive ? ' Your highest score is saved to the LMS.' : ''}
                  </p>
                </div>

                <div className="sm:text-right shrink-0">
                  <div className="text-3xl font-semibold tabular-nums text-sim-primary">
                    {scoringResult.scorePct}%
                  </div>
                  <div className="text-xs text-sim-muted tabular-nums">
                    {scoringResult.score} / {scoringResult.maxPoints} pts
                    {scoringResult.rawPoints < 0 ? ' (minimum score is 0%)' : ''}
                  </div>
                </div>
              </div>

              {/* 4-Metric Tabular Breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-sim-border text-xs">
                <div>
                  <span className="text-sim-muted block">Correct Flags (+20)</span>
                  <span className="text-base font-semibold tabular-nums text-[#15803D]">
                    {scoringResult.exactMatches}
                  </span>
                </div>
                <div>
                  <span className="text-sim-muted block">Wrong Category (+10)</span>
                  <span className="text-base font-semibold tabular-nums text-[#B45309]">
                    {scoringResult.impreciseCategoryMatches}
                  </span>
                </div>
                <div>
                  <span className="text-sim-muted block">Missed Issues (0)</span>
                  <span className="text-base font-semibold tabular-nums text-[#B91C1C]">
                    {scoringResult.missedFlaws}
                  </span>
                </div>
                <div>
                  <span className="text-sim-muted block">Incorrect Flags (-10)</span>
                  <span className="text-base font-semibold tabular-nums text-[#B91C1C]">
                    {scoringResult.falsePositives}
                  </span>
                </div>
              </div>

              {/* Post-Submission Guidance: Progressive Reveal vs. Full Audit Unlock */}
              {fullRevealUnlocked ? (
                hasModellingAuditFlags ? (
                  <p className="text-xs text-sim-ink bg-sim-highlight-muted/15 border border-sim-highlight-muted/40 rounded px-3 py-2">
                    Tip: Switch to the <strong>Modelling Figures</strong> tab in the left CRM pane
                    to inspect the newly unlocked post-review audit flags beside the verified
                    figures.
                  </p>
                ) : null
              ) : (
                <div className="bg-amber-50/80 border border-amber-200 rounded-md px-3.5 py-3 space-y-2 text-xs text-sim-ink">
                  <div className="flex items-start gap-2">
                    <Lightbulb
                      className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="space-y-1.5">
                      <p className="font-semibold text-sim-ink">
                        Attempt {feedbackVisibility?.attemptNumber ?? 1} Feedback — Keep Refining
                      </p>
                      <p className="text-sim-muted leading-relaxed">
                        {scoringResult.missedFlaws > 0
                          ? `You found ${scoringResult.detectedFlaws} of ${scoringResult.totalFlaws} compliance issues (${scoringResult.missedFlaws} still unflagged). Unflagged clauses stay hidden until you pass so you can practise spotting them yourself.`
                          : 'You spotted all compliance issues, but check your categories or incorrect flags below and retry to reach 80%+.'}
                      </p>

                      {feedbackVisibility?.showSectionHints ? (
                        <div className="pt-1">
                          <p className="font-semibold text-[#B45309]">
                            Section Hint — Take another look at:
                          </p>
                          <ul className="mt-1 list-disc pl-4 space-y-0.5 text-sim-ink">
                            {feedbackVisibility.missedSections.map((sec) => (
                              <li key={sec}>{sec}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}

                      {feedbackVisibility?.canUnlockStudyMode ? (
                        <div className="pt-1.5">
                          <button
                            type="button"
                            onClick={onUnlockStudyMode}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sim-primary bg-white border border-sim-primary hover:bg-sim-hover-tint hover:border-sim-accent rounded-md transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-2"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            Show Full Answer Key (Study Mode)
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              )}

              {/* Review Controls: Copy Summary + Retry + Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-sim-border">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sim-primary bg-white border border-sim-primary hover:bg-sim-hover-tint hover:border-sim-accent rounded-md transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-2"
                  >
                    {copyStatus === 'copied' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                        Copied QA Summary
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy QA Summary
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRetry(!scoringResult.passed)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-sim-primary hover:bg-sim-accent hover:shadow-[0_4px_12px_var(--sim-shadow-cta)] active:scale-[0.985] rounded-md transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-2"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    {scoringResult.passed ? 'Retry Scenario' : 'Revise & Retry'}
                  </button>
                  {!scoringResult.passed && scoringResult.flaggedCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => onRetry(false)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sim-ink bg-white border border-sim-ink/40 hover:bg-sim-hover-tint hover:border-sim-accent hover:text-sim-primary rounded-md transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-2"
                    >
                      Start Fresh
                    </button>
                  ) : null}
                </div>

                {/* Interactive Filter Tabs */}
                <div
                  role="group"
                  aria-label="Filter clause review"
                  className="flex flex-wrap items-center gap-1 p-1 max-w-full bg-white border border-sim-border rounded-md"
                >
                  {(
                    [
                      { id: 'all', label: `All (${scoringResult.evaluations.length})` },
                      ...(fullRevealUnlocked
                        ? [{ id: 'flaws', label: `Compliance Issues (${scoringResult.totalFlaws})` }]
                        : []),
                      { id: 'flagged', label: `Your Flags (${scoringResult.flaggedCount})` },
                      {
                        id: 'errors',
                        label: `${fullRevealUnlocked ? 'Needs Review' : 'Flag Fixes'} (${
                          fullRevealUnlocked
                            ? scoringResult.missedFlaws +
                              scoringResult.falsePositives +
                              scoringResult.impreciseCategoryMatches
                            : scoringResult.falsePositives +
                              scoringResult.impreciseCategoryMatches
                        })`,
                      },
                    ] as Array<{ id: ReviewFilter; label: string }>
                  ).map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      aria-pressed={activeReviewFilter === btn.id}
                      onClick={() => setReviewFilter(btn.id)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded transition-all duration-150 cursor-pointer whitespace-nowrap tabular-nums focus-visible:outline-2 focus-visible:outline-sim-accent ${
                        activeReviewFilter === btn.id
                          ? 'bg-sim-accent text-white shadow-xs'
                          : 'text-sim-ink hover:bg-sim-hover-tint hover:text-sim-accent'
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Clipboard Fallback Box if iframe restricts clipboard */}
              {copyStatus === 'fallback' && fallbackSummaryText ? (
                <div className="pt-2 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-sim-ink">
                    <span>
                      Clipboard access is restricted here — select and copy the summary below:
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCopyStatus('idle');
                        setFallbackSummaryText(null);
                      }}
                      className="text-sim-accent font-medium hover:underline cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <textarea
                    readOnly
                    rows={6}
                    value={fallbackSummaryText}
                    onFocus={(e) => e.currentTarget.select()}
                    className="w-full text-xs tabular-nums bg-white border border-sim-border rounded p-2 text-sim-ink focus-visible:outline-2 focus-visible:outline-sim-accent"
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Continuous SOA Document Sections */}
          {groups.map((group) => {
            const visibleClauses = group.clauses.filter((c) =>
              matchesReviewFilter(evalById.get(c.id))
            );
            if (visibleClauses.length === 0) return null;

            return (
              <div key={group.section} className="space-y-3">
                <h3 className="text-sm font-semibold text-sim-primary pb-1.5 border-b border-sim-border">
                  {group.section}
                </h3>

                <div className="space-y-3">
                  {visibleClauses.map((clause) => {
                    const clauseNumber =
                      cartridge.draftClauses.findIndex((c) => c.id === clause.id) + 1;
                    const existingFlag = flags[clause.id];
                    const isCleared = !existingFlag && clearedClauses.has(clause.id);
                    const isOpen = !isSubmitted && openClauseId === clause.id;
                    const evaluation = evalById.get(clause.id);
                    const revealLevel = evaluation
                      ? getClauseRevealLevel(evaluation, fullRevealUnlocked)
                      : 'neutral_hidden';

                    let containerStyle =
                      'border-sim-border bg-white hover:border-sim-accent hover:bg-sim-card-hover';
                    if (!isSubmitted) {
                      if (isOpen) {
                        containerStyle = 'border-sim-accent bg-sim-card-hover shadow-xs';
                      } else if (existingFlag) {
                        containerStyle =
                          'border-red-300 bg-red-50/40 hover:border-[#B91C1C] hover:bg-red-50/60';
                      } else if (isCleared) {
                        containerStyle =
                          'border-emerald-200 bg-emerald-50/20 hover:border-sim-accent hover:bg-sim-card-hover';
                      }
                    } else if (evaluation && revealLevel !== 'neutral_hidden') {
                      if (evaluation.outcome === 'exact_match') {
                        containerStyle = 'border-emerald-300 bg-emerald-50/35';
                      } else if (evaluation.outcome === 'imprecise_category') {
                        containerStyle = 'border-amber-300 bg-amber-50/45';
                      } else if (
                        evaluation.outcome === 'missed_flaw' ||
                        evaluation.outcome === 'false_positive'
                      ) {
                        containerStyle = 'border-red-300 bg-red-50/35';
                      } else {
                        containerStyle = 'border-sim-border bg-white';
                      }
                    } else if (isSubmitted) {
                      containerStyle = 'border-sim-border bg-white';
                    }

                    return (
                      <div
                        key={clause.id}
                        className={`border rounded-md transition-all duration-150 ${containerStyle}`}
                      >
                        {!isSubmitted ? (
                          <button
                            type="button"
                            onClick={() => openDrawerForClause(clause.id)}
                            aria-expanded={isOpen}
                            className="group w-full text-left p-4 block cursor-pointer focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-[-2px] rounded-md"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 text-xs">
                              <span className="tabular-nums font-medium text-sim-muted">
                                Clause {clauseNumber}
                              </span>
                              {existingFlag ? (
                                <span
                                  key={`flagged-${existingFlag.category}`}
                                  className="sim-status-ack inline-flex items-center gap-1 font-semibold text-[#B91C1C]"
                                >
                                  <Flag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                  Flagged · {existingFlag.category}
                                </span>
                              ) : isCleared ? (
                                <span
                                  key="cleared"
                                  className="sim-status-ack inline-flex items-center gap-1 font-semibold text-[#15803D]"
                                >
                                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                  Cleared
                                </span>
                              ) : (
                                <span
                                  className={`inline-flex items-center gap-0.5 font-medium transition-colors duration-150 ${
                                    isOpen
                                      ? 'text-sim-accent'
                                      : 'text-sim-muted group-hover:text-sim-accent'
                                  }`}
                                >
                                  {isOpen ? 'Reviewing clause' : 'Inspect / Flag'}
                                  {!isOpen ? (
                                    <ChevronRight
                                      className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                                      aria-hidden="true"
                                    />
                                  ) : null}
                                </span>
                              )}
                            </div>
                            <p className="text-[15px] leading-[1.65] text-sim-ink">
                              {clause.text}
                            </p>
                            {existingFlag?.note ? (
                              <p className="mt-2 text-xs text-sim-muted pt-2 border-t border-red-200/70">
                                <span className="font-semibold text-sim-ink">Your note:</span>{' '}
                                {existingFlag.note}
                              </p>
                            ) : null}
                          </button>
                        ) : (
                          <div className="p-4 space-y-3">
                            {/* Post-Submission Clause Header */}
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="tabular-nums font-medium text-sim-muted">
                                Clause {clauseNumber}
                                {revealLevel === 'full'
                                  ? clause.isFlaw
                                    ? ` · Severity: ${clause.severity}`
                                    : ' · Compliant Clause'
                                  : ''}
                              </span>

                              {evaluation && revealLevel !== 'neutral_hidden' ? (
                                <OutcomeLabel evaluation={evaluation} />
                              ) : null}
                            </div>

                            {/* Clause Prose */}
                            <p className="text-[15px] leading-[1.65] text-sim-ink">
                              {clause.text}
                            </p>

                            {/* Detailed Feedback & Citations (Gated by Progressive Reveal) */}
                            {evaluation && revealLevel === 'category_hint_only' ? (
                              <div className="pt-3 border-t border-sim-border space-y-2 text-xs leading-relaxed">
                                {evaluation.selectedCategory ? (
                                  <p className="text-[#B45309]">
                                    <span className="font-semibold">Your Flagged Category:</span>{' '}
                                    {evaluation.selectedCategory}
                                  </p>
                                ) : null}
                                {evaluation.learnerNote ? (
                                  <p className="text-sim-ink">
                                    <span className="font-semibold text-sim-ink">
                                      Your Return Note:
                                    </span>{' '}
                                    {evaluation.learnerNote}
                                  </p>
                                ) : null}
                                <p className="text-sim-ink">
                                  <span className="font-semibold text-[#B45309]">Guidance:</span>{' '}
                                  You spotted a real compliance issue here, but the category
                                  isn&apos;t the best fit. Check the <strong>QA Job Aid</strong> and
                                  try a more accurate category on your next attempt.
                                </p>
                              </div>
                            ) : evaluation && revealLevel === 'full' ? (
                              <div className="pt-3 border-t border-sim-border space-y-2 text-xs leading-relaxed">
                                {clause.isFlaw ? (
                                  <p className="text-sim-ink">
                                    <span className="font-semibold text-sim-primary">
                                      Correct Category:
                                    </span>{' '}
                                    {clause.flawCategory}
                                  </p>
                                ) : null}

                                {evaluation.selectedCategory &&
                                (!clause.isFlaw ||
                                  evaluation.selectedCategory !== clause.flawCategory) ? (
                                  <p className="text-[#B45309]">
                                    <span className="font-semibold">Your Flagged Category:</span>{' '}
                                    {evaluation.selectedCategory}
                                  </p>
                                ) : null}

                                <p className="text-sim-ink">
                                  <span className="font-semibold text-sim-ink">
                                    Audit Rationale:
                                  </span>{' '}
                                  {clause.feedback}
                                </p>

                                {clause.isFlaw && evaluation.learnerNote ? (
                                  <div className="space-y-1.5 pt-1">
                                    <p className="text-[11px] font-semibold text-sim-muted">
                                      Compare your return note against the model QA remediation:
                                    </p>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                      <div className="bg-sim-canvas border border-sim-border rounded p-2.5">
                                        <p className="font-semibold text-sim-ink mb-1">
                                          Your Return Note
                                        </p>
                                        <p className="text-sim-ink">{evaluation.learnerNote}</p>
                                      </div>
                                      <div className="bg-sim-hover-tint/60 border border-sim-accent/25 rounded p-2.5">
                                        <p className="font-semibold text-sim-primary mb-1">
                                          Model QA Remediation
                                        </p>
                                        <p className="text-sim-ink">
                                          {clause.expectedRemediation}
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    {evaluation.learnerNote ? (
                                      <p className="text-sim-ink">
                                        <span className="font-semibold text-sim-ink">
                                          Your Return Note:
                                        </span>{' '}
                                        {evaluation.learnerNote}
                                      </p>
                                    ) : null}
                                    {clause.isFlaw ? (
                                      <p className="text-sim-ink">
                                        <span className="font-semibold text-sim-ink">
                                          Model QA Remediation:
                                        </span>{' '}
                                        {clause.expectedRemediation}
                                      </p>
                                    ) : null}
                                  </>
                                )}

                                <p className="text-sim-muted tabular-nums">
                                  Citation: {clause.citation}
                                </p>
                              </div>
                            ) : null}
                          </div>
                        )}

                        {/* Inline QA Comment Drawer (Pre-Submission) */}
                        {isOpen ? (
                          <div
                            ref={openDrawerRef}
                            className="sim-drawer-enter border-t border-sim-border bg-sim-canvas p-4 space-y-4"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-sim-ink cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={draftFlagged}
                                  onChange={(e) => {
                                    setDraftFlagged(e.target.checked);
                                    setDrawerValidationError(null);
                                  }}
                                  className="w-4 h-4 accent-sim-primary rounded cursor-pointer focus-visible:outline-2 focus-visible:outline-sim-accent"
                                />
                                Flag a Compliance Issue
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenClauseId(null);
                                  setDrawerValidationError(null);
                                }}
                                aria-label="Close QA comment drawer"
                                className="text-sim-muted hover:text-sim-accent p-1 rounded transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sim-accent"
                              >
                                <X className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>

                            <div>
                              <div
                                data-open={draftFlagged}
                                aria-hidden={!draftFlagged}
                                inert={!draftFlagged || undefined}
                                className="sim-collapse"
                              >
                                <div className="sim-collapse-inner">
                                  <div className="space-y-3">
                                    <div>
                                      <label
                                        htmlFor={`cat-select-${clause.id}`}
                                        className="block text-xs font-semibold text-sim-ink mb-1"
                                      >
                                        Compliance Issue Category (required)
                                      </label>
                                      <select
                                        id={`cat-select-${clause.id}`}
                                        value={draftCategory}
                                        onChange={(e) => {
                                          setDraftCategory(e.target.value);
                                          setDrawerValidationError(null);
                                        }}
                                        className="w-full bg-white border border-sim-border hover:border-sim-accent rounded-md px-3 py-2 text-sm text-sim-ink transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sim-accent"
                                      >
                                        <option value="">
                                          — Select a compliance issue category —
                                        </option>
                                        {cartridge.scoringRules.flawCategories.map((cat) => (
                                          <option key={cat} value={cat}>
                                            {cat}
                                          </option>
                                        ))}
                                      </select>
                                      <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2 text-[11px] text-sim-muted">
                                        <span>
                                          {draftCategory && CATEGORY_SCOPE_DESCRIPTIONS[draftCategory]
                                            ? CATEGORY_SCOPE_DESCRIPTIONS[draftCategory]
                                            : 'Pick the category that best describes the root compliance issue.'}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={onOpenToolkit}
                                          className="font-semibold text-sim-primary hover:underline cursor-pointer whitespace-nowrap shrink-0"
                                        >
                                          Not sure? Open QA Job Aid
                                        </button>
                                      </div>
                                    </div>

                                    <div>
                                      <label
                                        htmlFor={`note-input-${clause.id}`}
                                        className="block text-xs font-semibold text-sim-ink mb-1"
                                      >
                                        Return Note to Paraplanner / Adviser (Optional)
                                      </label>
                                      <textarea
                                        id={`note-input-${clause.id}`}
                                        rows={3}
                                        value={draftNote}
                                        onChange={(e) => setDraftNote(e.target.value)}
                                        placeholder="Briefly note what needs to be fixed before adviser sign-off..."
                                        className="w-full bg-white border border-sim-border hover:border-sim-accent rounded-md px-3 py-2 text-sm text-sim-ink placeholder:text-sim-muted/70 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-sim-accent"
                                      />
                                      {scormActive ? (
                                        <p className="text-[11px] text-sim-muted mt-1 tabular-nums">
                                          Flags save automatically; notes up to {MAX_SCORM_NOTE_CHARS}{' '}
                                          characters are saved if you close this window.
                                        </p>
                                      ) : null}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {!draftFlagged ? (
                                <p className="text-xs text-sim-muted">
                                  Leave unchecked if this clause reconciles cleanly with the Fact
                                  Find, Modelling Figures, and Verification File Notes.
                                </p>
                              ) : null}
                            </div>

                            {drawerValidationError ? (
                              <p
                                role="alert"
                                className="sim-status-ack text-xs font-semibold text-[#B91C1C]"
                              >
                                {drawerValidationError}
                              </p>
                            ) : null}

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <div>
                                {existingFlag ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onRemoveFlag(clause.id, false);
                                      setOpenClauseId(null);
                                      setDrawerValidationError(null);
                                    }}
                                    className="text-xs font-semibold text-[#B91C1C] hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-sim-accent rounded"
                                  >
                                    Remove Flag
                                  </button>
                                ) : isCleared ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onRemoveFlag(clause.id, false);
                                      setOpenClauseId(null);
                                      setDrawerValidationError(null);
                                    }}
                                    className="text-xs font-semibold text-sim-muted hover:text-sim-accent hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-sim-accent rounded"
                                  >
                                    Unmark Cleared
                                  </button>
                                ) : null}
                              </div>

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenClauseId(null);
                                    setDrawerValidationError(null);
                                  }}
                                  className="px-3 py-1.5 text-xs font-medium text-sim-ink bg-white border border-sim-ink/40 hover:bg-sim-hover-tint hover:border-sim-accent hover:text-sim-primary rounded-md transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-2"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveDrawer(clause.id)}
                                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-sim-primary hover:bg-sim-accent hover:shadow-[0_4px_12px_var(--sim-shadow-cta)] active:scale-[0.985] rounded-md transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-2"
                                >
                                  {draftFlagged ? 'Save Flag' : 'Mark Cleared'}
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Empty Filter State in Post-Submission Review */}
          {isSubmitted &&
          scoringResult &&
          scoringResult.evaluations.filter((e) => matchesReviewFilter(e)).length === 0 ? (
            <div className="bg-sim-canvas border border-sim-border rounded-md p-6 text-center space-y-2">
              <p className="text-sm font-semibold text-sim-ink">
                No clauses match the current filter.
              </p>
              <button
                type="button"
                onClick={() => setReviewFilter('all')}
                className="text-xs font-semibold text-sim-accent hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-sim-accent rounded"
              >
                Show all {scoringResult.evaluations.length} clauses
              </button>
            </div>
          ) : null}

          {/* Bottom Submit Bar (Pre-Submission Convenience) */}
          {!isSubmitted ? (
            <div className="pt-4 border-t border-sim-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-6">
              <p className="text-xs text-sim-muted">
                Completed your cross-check against all three CRM tabs? Submit to grade your pre-vet
                review and unlock statutory remediation feedback.
              </p>
              <button
                type="button"
                onClick={onRequestSubmit}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-sim-primary hover:bg-sim-accent hover:shadow-[0_4px_12px_var(--sim-shadow-cta)] active:scale-[0.985] rounded-md transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-2 focus-visible:outline-sim-accent focus-visible:outline-offset-2"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                Submit Pre-Vet Review ({flaggedCount} Flagged)
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function OutcomeLabel({ evaluation }: { evaluation: ClauseEvaluation }) {
  switch (evaluation.outcome) {
    case 'exact_match':
      return (
        <span className="inline-flex items-center gap-1 font-semibold text-[#15803D] tabular-nums">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          Correct Flag (+{evaluation.pointsDelta})
        </span>
      );
    case 'imprecise_category':
      return (
        <span className="inline-flex items-center gap-1 font-semibold text-[#B45309] tabular-nums">
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          Issue Found — Wrong Category (+{evaluation.pointsDelta})
        </span>
      );
    case 'missed_flaw':
      return (
        <span className="inline-flex items-center gap-1 font-semibold text-[#B91C1C] tabular-nums">
          <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
          Missed Issue (0)
        </span>
      );
    case 'false_positive':
      return (
        <span className="inline-flex items-center gap-1 font-semibold text-[#B91C1C] tabular-nums">
          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          Incorrect Flag ({evaluation.pointsDelta})
        </span>
      );
    case 'clean_cleared':
      return (
        <span className="inline-flex items-center gap-1 font-medium text-sim-muted tabular-nums">
          <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Compliant — Cleared
        </span>
      );
  }
}
