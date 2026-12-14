import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCopy,
  Flag,
  RotateCcw,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import { formatQaReviewSummary } from '../core/summaryFormatter.ts';
import type {
  ClauseEvaluation,
  DraftClause,
  LearnerFlagsMap,
  PersistedScenarioRecord,
  ScenarioCartridge,
  ScoringResult,
} from '../core/types.ts';

type ReviewFilter = 'all' | 'flaws' | 'flagged' | 'errors';

interface SoaPaneProps {
  cartridge: ScenarioCartridge;
  flags: LearnerFlagsMap;
  isSubmitted: boolean;
  scoringResult: ScoringResult | null;
  scenarioRecord: PersistedScenarioRecord | undefined;
  scormActive: boolean;
  confirmingZeroSubmit: boolean;
  onCancelZeroSubmit: () => void;
  onConfirmZeroSubmit: () => void;
  onRequestSubmit: () => void;
  onSaveFlag: (clauseId: string, category: string, note: string) => void;
  onRemoveFlag: (clauseId: string) => void;
  onRetry: () => void;
}

interface ClauseGroup {
  section: string;
  clauses: DraftClause[];
}

export function SoaPane({
  cartridge,
  flags,
  isSubmitted,
  scoringResult,
  scenarioRecord,
  scormActive,
  confirmingZeroSubmit,
  onCancelZeroSubmit,
  onConfirmZeroSubmit,
  onRequestSubmit,
  onSaveFlag,
  onRemoveFlag,
  onRetry,
}: SoaPaneProps) {
  const [openClauseId, setOpenClauseId] = useState<string | null>(null);
  const [draftFlagged, setDraftFlagged] = useState(false);
  const [draftCategory, setDraftCategory] = useState('');
  const [draftNote, setDraftNote] = useState('');
  const [drawerValidationError, setDrawerValidationError] = useState<string | null>(null);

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

  const openDrawerForClause = (clauseId: string) => {
    if (isSubmitted) return;
    if (openClauseId === clauseId) {
      setOpenClauseId(null);
      setDrawerValidationError(null);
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
      onRemoveFlag(clauseId);
      setOpenClauseId(null);
      setDrawerValidationError(null);
      return;
    }
    if (!draftCategory) {
      setDrawerValidationError('Select one of the 7 canonical breach categories before saving.');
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

  const handleCopySummary = async () => {
    if (!scoringResult) return;
    const text = formatQaReviewSummary(cartridge, scoringResult);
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
    switch (reviewFilter) {
      case 'all':
        return true;
      case 'flaws':
        return ev.clause.isFlaw;
      case 'flagged':
        return ev.flagged;
      case 'errors':
        return (
          ev.outcome === 'missed_flaw' ||
          ev.outcome === 'false_positive' ||
          ev.outcome === 'imprecise_category'
        );
    }
  };

  return (
    <section
      aria-label="Draft Statement of Advice Review"
      className="flex flex-col h-full bg-white min-h-0"
    >
      {/* SOA Document Pane Header */}
      <div className="bg-white border-b border-[#E2E8F0] px-5 py-3 shrink-0">
        <h2 className="text-sm font-semibold text-[#0020A5]">
          {isSubmitted ? 'Post-Submission Formative QA Review' : 'Draft Statement of Advice'}
        </h2>
        <p className="text-xs text-[#5C5959] mt-0.5">
          {isSubmitted
            ? 'Review each clause outcome, audit rationale, and required remediation below.'
            : 'Click any clause below to review or flag a compliance issue.'}
        </p>
      </div>

      {/* Inline Confirmation Banner for Zero-Flag Submission (No window.confirm) */}
      {!isSubmitted && confirmingZeroSubmit ? (
        <div
          role="alert"
          className="bg-amber-50 border-b border-amber-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0"
        >
          <div className="flex items-start gap-2 text-xs text-amber-900">
            <AlertTriangle
              className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              You have flagged <strong>0 clauses</strong>. Submitting now will score 0% and reveal
              all planted breaches. Continue?
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onConfirmZeroSubmit}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0020A5] hover:bg-[#157AC0] rounded transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#157AC0] focus-visible:outline-offset-2"
            >
              Confirm Submit
            </button>
            <button
              type="button"
              onClick={onCancelZeroSubmit}
              className="px-3 py-1.5 text-xs font-medium text-[#00263E] bg-white border border-[#00263E]/40 hover:bg-[#EEF5FB] hover:border-[#157AC0] hover:text-[#0020A5] rounded transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#157AC0] focus-visible:outline-offset-2"
            >
              Keep Reviewing
            </button>
          </div>
        </div>
      ) : null}

      {/* Scrollable Document / Review Area */}
      <div className="flex-1 overflow-y-auto px-5 lg:px-7 py-5 min-h-0">
        <div className="max-w-[74ch] mx-auto space-y-6">
          {/* Post-Submission Summary Panel */}
          {isSubmitted && scoringResult ? (
            <div className="bg-[#F7F9FC] border border-[#E2E8F0] rounded-lg p-5 space-y-4">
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
                  <p className="text-xs text-[#5C5959] tabular-nums">
                    Pass gate requires &ge; {scoringResult.passThresholdPct}% AND &ge;{' '}
                    {scoringResult.minFlawsRequiredToPass} of {scoringResult.totalFlaws} planted
                    flaws detected.
                    {scenarioRecord?.bestScore !== null && scenarioRecord?.bestScore !== undefined
                      ? ` Best recorded score: ${scenarioRecord.bestScore}%${
                          scenarioRecord.everPassed ? ' (Passed)' : ''
                        }.`
                      : ''}
                    {scormActive ? ' Highest score synced to LMS SCORM 1.2.' : ''}
                  </p>
                </div>

                <div className="sm:text-right shrink-0">
                  <div className="text-3xl font-semibold tabular-nums text-[#0020A5]">
                    {scoringResult.scorePct}%
                  </div>
                  <div className="text-xs text-[#5C5959] tabular-nums">
                    {scoringResult.score} / {scoringResult.maxPoints} pts
                    {scoringResult.rawPoints < 0 ? ` (floored from ${scoringResult.rawPoints})` : ''}
                  </div>
                </div>
              </div>

              {/* 4-Metric Tabular Breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#E2E8F0] text-xs">
                <div>
                  <span className="text-[#5C5959] block">Exact Matches (+20)</span>
                  <span className="text-base font-semibold tabular-nums text-[#15803D]">
                    {scoringResult.exactMatches}
                  </span>
                </div>
                <div>
                  <span className="text-[#5C5959] block">Imprecise Cat. (+10)</span>
                  <span className="text-base font-semibold tabular-nums text-[#B45309]">
                    {scoringResult.impreciseCategoryMatches}
                  </span>
                </div>
                <div>
                  <span className="text-[#5C5959] block">Missed Flaws (0)</span>
                  <span className="text-base font-semibold tabular-nums text-[#B91C1C]">
                    {scoringResult.missedFlaws}
                  </span>
                </div>
                <div>
                  <span className="text-[#5C5959] block">False Positives (-10)</span>
                  <span className="text-base font-semibold tabular-nums text-[#B91C1C]">
                    {scoringResult.falsePositives}
                  </span>
                </div>
              </div>

              {/* Post-Submission Note on CRM Modelling Audit Flags */}
              <p className="text-xs text-[#00263E] bg-[#71C7B9]/15 border border-[#71C7B9]/40 rounded px-3 py-2">
                Tip: Switch to the <strong>Modelling Figures</strong> tab in the left CRM pane to
                inspect the newly unlocked post-review audit flags beside the verified figures.
              </p>

              {/* Review Controls: Copy Summary + Retry + Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0]">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0020A5] bg-white border border-[#0020A5] hover:bg-[#EEF5FB] hover:border-[#157AC0] rounded-md transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#157AC0] focus-visible:outline-offset-2"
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
                    onClick={onRetry}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0020A5] hover:bg-[#157AC0] hover:-translate-y-px hover:shadow-[0_4px_12px_rgba(0,32,165,0.22)] active:translate-y-0 rounded-md transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#157AC0] focus-visible:outline-offset-2"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Retry Scenario
                  </button>
                </div>

                {/* Interactive Filter Tabs */}
                <div
                  role="group"
                  aria-label="Filter clause review"
                  className="flex items-center gap-1 p-1 bg-white border border-[#E2E8F0] rounded-md"
                >
                  {(
                    [
                      { id: 'all', label: `All (${scoringResult.evaluations.length})` },
                      { id: 'flaws', label: `Planted Flaws (${scoringResult.totalFlaws})` },
                      { id: 'flagged', label: `Your Flags (${scoringResult.flaggedCount})` },
                      {
                        id: 'errors',
                        label: `Gaps (${
                          scoringResult.missedFlaws +
                          scoringResult.falsePositives +
                          scoringResult.impreciseCategoryMatches
                        })`,
                      },
                    ] as const
                  ).map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => setReviewFilter(btn.id)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded transition-all duration-150 cursor-pointer whitespace-nowrap tabular-nums focus-visible:outline-2 focus-visible:outline-[#157AC0] ${
                        reviewFilter === btn.id
                          ? 'bg-[#157AC0] text-white shadow-xs'
                          : 'text-[#00263E] hover:bg-[#EEF5FB] hover:text-[#157AC0]'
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
                  <div className="flex items-center justify-between text-xs text-[#00263E]">
                    <span>
                      Clipboard access is restricted here — select and copy the summary below:
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCopyStatus('idle');
                        setFallbackSummaryText(null);
                      }}
                      className="text-[#157AC0] font-medium hover:underline cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <textarea
                    readOnly
                    rows={6}
                    value={fallbackSummaryText}
                    onFocus={(e) => e.currentTarget.select()}
                    className="w-full text-xs tabular-nums bg-white border border-[#E2E8F0] rounded p-2 text-[#00263E] focus-visible:outline-2 focus-visible:outline-[#157AC0]"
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
                <h3 className="text-sm font-semibold text-[#0020A5] pb-1.5 border-b border-[#E2E8F0]">
                  {group.section}
                </h3>

                <div className="space-y-3">
                  {visibleClauses.map((clause) => {
                    const clauseNumber =
                      cartridge.draftClauses.findIndex((c) => c.id === clause.id) + 1;
                    const existingFlag = flags[clause.id];
                    const isOpen = !isSubmitted && openClauseId === clause.id;
                    const evaluation = evalById.get(clause.id);

                    let containerStyle =
                      'border-[#E2E8F0] bg-white hover:border-[#157AC0] hover:bg-[#F4F8FC]';
                    if (!isSubmitted) {
                      if (isOpen) {
                        containerStyle = 'border-[#157AC0] bg-[#F4F8FC] shadow-xs';
                      } else if (existingFlag) {
                        containerStyle =
                          'border-red-300 bg-red-50/40 hover:border-[#B91C1C] hover:bg-red-50/60';
                      }
                    } else if (evaluation) {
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
                        containerStyle = 'border-[#E2E8F0] bg-white';
                      }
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
                            className="group w-full text-left p-4 block cursor-pointer focus-visible:outline-2 focus-visible:outline-[#157AC0] focus-visible:outline-offset-[-2px] rounded-md"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 text-xs">
                              <span className="tabular-nums font-medium text-[#5C5959]">
                                Clause {clauseNumber}{' '}
                                <span className="text-[#5C5959]/75">· Ref: {clause.id}</span>
                              </span>
                              {existingFlag ? (
                                <span className="inline-flex items-center gap-1 font-semibold text-[#B91C1C]">
                                  <Flag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                  Flagged · {existingFlag.category}
                                </span>
                              ) : (
                                <span
                                  className={`inline-flex items-center gap-0.5 font-medium transition-colors duration-150 ${
                                    isOpen
                                      ? 'text-[#157AC0]'
                                      : 'text-[#5C5959] group-hover:text-[#157AC0]'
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
                            <p className="text-[15px] leading-[1.65] text-[#00263E]">
                              {clause.text}
                            </p>
                            {existingFlag?.note ? (
                              <p className="mt-2 text-xs text-[#5C5959] pt-2 border-t border-red-200/70">
                                <span className="font-semibold text-[#00263E]">Your note:</span>{' '}
                                {existingFlag.note}
                              </p>
                            ) : null}
                          </button>
                        ) : (
                          <div className="p-4 space-y-3">
                            {/* Post-Submission Clause Header */}
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="tabular-nums font-medium text-[#5C5959]">
                                Clause {clauseNumber} · Ref: {clause.id}
                                {clause.isFlaw
                                  ? ` · Severity: ${clause.severity}`
                                  : ' · Compliant Clause'}
                              </span>

                              {evaluation ? <OutcomeLabel evaluation={evaluation} /> : null}
                            </div>

                            {/* Clause Prose */}
                            <p className="text-[15px] leading-[1.65] text-[#00263E]">
                              {clause.text}
                            </p>

                            {/* Detailed Feedback & Citations */}
                            {evaluation ? (
                              <div className="pt-3 border-t border-[#E2E8F0] space-y-2 text-xs leading-relaxed">
                                {clause.isFlaw ? (
                                  <p className="text-[#00263E]">
                                    <span className="font-semibold text-[#0020A5]">
                                      Canonical Category:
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

                                {evaluation.learnerNote ? (
                                  <p className="text-[#00263E]">
                                    <span className="font-semibold text-[#00263E]">
                                      Your Remediation Note:
                                    </span>{' '}
                                    {evaluation.learnerNote}
                                  </p>
                                ) : null}

                                <p className="text-[#00263E]">
                                  <span className="font-semibold text-[#00263E]">
                                    Audit Rationale:
                                  </span>{' '}
                                  {clause.feedback}
                                </p>

                                {clause.isFlaw ? (
                                  <p className="text-[#00263E]">
                                    <span className="font-semibold text-[#00263E]">
                                      Expected Remediation:
                                    </span>{' '}
                                    {clause.expectedRemediation}
                                  </p>
                                ) : null}

                                <p className="text-[#5C5959] tabular-nums">
                                  Citation: {clause.citation}
                                </p>
                              </div>
                            ) : null}
                          </div>
                        )}

                        {/* Inline QA Comment Drawer (Pre-Submission) */}
                        {isOpen ? (
                          <div className="border-t border-[#E2E8F0] bg-[#F7F9FC] p-4 space-y-4">
                            <div className="flex items-center justify-between gap-3">
                              <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#00263E] cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={draftFlagged}
                                  onChange={(e) => {
                                    setDraftFlagged(e.target.checked);
                                    setDrawerValidationError(null);
                                  }}
                                  className="w-4 h-4 accent-[#0020A5] rounded cursor-pointer focus-visible:outline-2 focus-visible:outline-[#157AC0]"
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
                                className="text-[#5C5959] hover:text-[#157AC0] p-1 rounded transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#157AC0]"
                              >
                                <X className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>

                            {draftFlagged ? (
                              <div className="space-y-3">
                                <div>
                                  <label
                                    htmlFor={`cat-select-${clause.id}`}
                                    className="block text-xs font-semibold text-[#00263E] mb-1"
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
                                    className="w-full bg-white border border-[#E2E8F0] hover:border-[#157AC0] rounded-md px-3 py-2 text-sm text-[#00263E] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#157AC0]"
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
                                </div>

                                <div>
                                  <label
                                    htmlFor={`note-input-${clause.id}`}
                                    className="block text-xs font-semibold text-[#00263E] mb-1"
                                  >
                                    Return Note to Paraplanner / Adviser (Optional)
                                  </label>
                                  <textarea
                                    id={`note-input-${clause.id}`}
                                    rows={3}
                                    value={draftNote}
                                    onChange={(e) => setDraftNote(e.target.value)}
                                    placeholder="Briefly note what needs to be fixed before adviser sign-off..."
                                    className="w-full bg-white border border-[#E2E8F0] hover:border-[#157AC0] rounded-md px-3 py-2 text-sm text-[#00263E] placeholder:text-[#5C5959]/70 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#157AC0]"
                                  />
                                </div>
                              </div>
                            ) : (
                              <p className="text-xs text-[#5C5959]">
                                Leave unchecked if this clause reconciles cleanly with the Fact
                                Find, Modelling Figures, and Verification File Notes.
                              </p>
                            )}

                            {drawerValidationError ? (
                              <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                                {drawerValidationError}
                              </p>
                            ) : null}

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <div>
                                {existingFlag ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onRemoveFlag(clause.id);
                                      setOpenClauseId(null);
                                      setDrawerValidationError(null);
                                    }}
                                    className="text-xs font-semibold text-[#B91C1C] hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-[#157AC0] rounded"
                                  >
                                    Remove Flag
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
                                  className="px-3 py-1.5 text-xs font-medium text-[#00263E] bg-white border border-[#00263E]/40 hover:bg-[#EEF5FB] hover:border-[#157AC0] hover:text-[#0020A5] rounded-md transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#157AC0] focus-visible:outline-offset-2"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveDrawer(clause.id)}
                                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0020A5] hover:bg-[#157AC0] hover:-translate-y-px hover:shadow-[0_4px_12px_rgba(0,32,165,0.22)] active:translate-y-0 rounded-md transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#157AC0] focus-visible:outline-offset-2"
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
            <div className="bg-[#F7F9FC] border border-[#E2E8F0] rounded-md p-6 text-center space-y-2">
              <p className="text-sm font-semibold text-[#00263E]">
                No clauses match the current filter.
              </p>
              <button
                type="button"
                onClick={() => setReviewFilter('all')}
                className="text-xs font-semibold text-[#157AC0] hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-[#157AC0] rounded"
              >
                Show all {scoringResult.evaluations.length} clauses
              </button>
            </div>
          ) : null}

          {/* Bottom Submit Bar (Pre-Submission Convenience) */}
          {!isSubmitted ? (
            <div className="pt-4 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-6">
              <p className="text-xs text-[#5C5959]">
                Completed your cross-check against all three CRM tabs? Submit to grade your pre-vet
                review and unlock statutory remediation feedback.
              </p>
              <button
                type="button"
                onClick={onRequestSubmit}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0020A5] hover:bg-[#157AC0] hover:-translate-y-px hover:shadow-[0_4px_12px_rgba(0,32,165,0.22)] active:translate-y-0 rounded-md transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-2 focus-visible:outline-[#157AC0] focus-visible:outline-offset-2"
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
          Exact Match (+{evaluation.pointsDelta})
        </span>
      );
    case 'imprecise_category':
      return (
        <span className="inline-flex items-center gap-1 font-semibold text-[#B45309] tabular-nums">
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          Imprecise Category (+{evaluation.pointsDelta})
        </span>
      );
    case 'missed_flaw':
      return (
        <span className="inline-flex items-center gap-1 font-semibold text-[#B91C1C] tabular-nums">
          <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
          Missed Flaw (0)
        </span>
      );
    case 'false_positive':
      return (
        <span className="inline-flex items-center gap-1 font-semibold text-[#B91C1C] tabular-nums">
          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          False Positive ({evaluation.pointsDelta})
        </span>
      );
    case 'clean_cleared':
      return (
        <span className="inline-flex items-center gap-1 font-medium text-[#5C5959] tabular-nums">
          <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Clean Cleared (0)
        </span>
      );
  }
}
