import { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Download,
  Info,
  Lock,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { getHubScenarios } from '../core/routing.ts';
import type { PersistedStoreV1, ScenarioManifest } from '../core/types.ts';

interface ScenarioHubProps {
  manifest: ScenarioManifest;
  store: PersistedStoreV1;
  scormActive: boolean;
  storageWarning: string | null;
  quarantinedRaw: string | null;
  onLaunchScenario: (scenarioId: string) => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => { ok: boolean; error?: string };
  onResetAllProgress: () => void;
  onDownloadQuarantine: () => void;
  onDismissQuarantine: () => void;
}

function formatDifficultyBadge(difficulty: string): string {
  return difficulty.replace(/\s*[—–-]\s*/, ' · ');
}

function formatExperienceTag(targetExperience: string): string {
  if (/3[–-]4\s*months/i.test(targetExperience)) {
    return '3–4 months experience';
  }
  if (/1\+\s*year/i.test(targetExperience)) {
    return '1+ year experience';
  }
  return targetExperience.replace(/\s*\([^)]*\)\s*/g, '').trim();
}

function extractRulesChip(regulatoryBaseline: string): string | null {
  const match = regulatoryBaseline.match(/FY\d{4}[–-]\d{2}/);
  return match ? `${match[0]} Rules` : null;
}

function formatCaseTitle(rawTitle: string): string {
  const withoutLevel = rawTitle.replace(/^Level\s+\d+\s+[^—–-]+[—–-]\s*/i, '').trim();
  const withoutComingTag = withoutLevel.replace(/\s*\(Coming[^)]*\)\s*$/i, '').trim();
  const clientMatch = withoutComingTag.match(/^(.*?)\s*\(([^)]+)\)$/);
  if (clientMatch) {
    return `${clientMatch[1].trim()} — ${clientMatch[2].trim()}`;
  }
  return withoutComingTag;
}

export function ScenarioHub({
  manifest,
  store,
  scormActive,
  storageWarning,
  quarantinedRaw,
  onLaunchScenario,
  onExportBackup,
  onImportBackup,
  onResetAllProgress,
  onDownloadQuarantine,
  onDismissQuarantine,
}: ScenarioHubProps) {
  const { active, comingSoon } = getHubScenarios(manifest);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [scoringExpanded, setScoringExpanded] = useState(false);
  const [storagePanelOpen, setStoragePanelOpen] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [utilityFeedback, setUtilityFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  // Read-only UI check: keep upcoming roadmap hidden from default trainee Hub;
  // reveal strictly to trainers/owners via ?preview=roadmap.
  const showRoadmapPreview =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('preview') === 'roadmap';

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const res = onImportBackup(text);
      if (res.ok) {
        setUtilityFeedback({
          tone: 'success',
          message: 'Progress backup restored and verified cleanly.',
        });
      } else {
        setUtilityFeedback({
          tone: 'error',
          message: res.error ?? 'Unable to import backup file.',
        });
      }
    } catch {
      setUtilityFeedback({
        tone: 'error',
        message: 'Could not read the selected JSON file.',
      });
    }
  };

  return (
    <main className="flex-1 flex flex-col bg-[#F9F8FC] px-4 lg:px-8 pt-5 pb-4">
      <div className="max-w-6xl w-full mx-auto flex-1 flex flex-col gap-5">
        {/* Compact Hero Banner (Moodle-iFrame Safe: <= 140px) */}
        <section className="rounded-lg overflow-hidden border border-[#43307A]">
          <div className="bg-[#43307A] text-white px-6 py-4 lg:px-7 lg:py-4">
            <p className="text-xs font-semibold text-[#FDE68A] tracking-wide">
              AU Paraplanning Training
            </p>
            <h1 className="text-xl lg:text-2xl font-semibold tracking-tight text-white mt-0.5 text-balance">
              SOA Pre-Vet Practice Lab
            </h1>
            <p className="text-sm text-slate-100 mt-1 leading-snug max-w-3xl">
              Review each client&apos;s file against their draft Statement of Advice to spot
              compliance issues before adviser sign-off.
            </p>
          </div>

          {/* Learner-Centric Mastery Strip with Collapsible Scoring Guidance */}
          <div className="bg-[#1E1B2E] text-slate-100 px-6 py-2.5 lg:px-7 border-t border-[#A78BFA]/30">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <p className="tabular-nums text-slate-100">
                <strong className="text-[#FDE68A] font-semibold">Mastery Target:</strong> Score
                80%+ by identifying at least 4 of 5 hidden issues.
              </p>
              <button
                type="button"
                aria-expanded={scoringExpanded}
                onClick={() => setScoringExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FDE68A] hover:text-white transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FDE68A] focus-visible:outline-offset-2 rounded"
              >
                <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                How Scoring Works
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    scoringExpanded ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>

            {scoringExpanded ? (
              <p className="mt-2 pt-2 border-t border-white/15 text-xs text-slate-200 leading-relaxed">
                Choose the matching compliance category for full marks; flagging compliant clauses
                deducts points to discourage guesswork.
              </p>
            ) : null}
          </div>
        </section>

        {/* Storage Quarantine / Warning Notice */}
        {!scormActive && (storageWarning || quarantinedRaw) ? (
          <div
            role="alert"
            className="bg-amber-50 border border-amber-200 rounded-md p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-sm text-amber-900">
              <AlertTriangle
                className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p>{storageWarning ?? 'A corrupted local storage snapshot was quarantined.'}</p>
            </div>
            {quarantinedRaw ? (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onDownloadQuarantine}
                  className="px-3 py-1.5 text-xs font-medium text-[#1E1B2E] bg-white border border-amber-300 rounded hover:bg-[#F5F3FF] hover:border-[#6D4CC2] transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#6D4CC2] focus-visible:outline-offset-2"
                >
                  Export Raw Blob
                </button>
                <button
                  type="button"
                  onClick={onDismissQuarantine}
                  className="px-3 py-1.5 text-xs font-medium text-[#B45309] hover:underline transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#6D4CC2] focus-visible:outline-offset-2 rounded"
                >
                  Dismiss
                </button>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Choose a Practice Case */}
        <section aria-labelledby="active-scenarios-heading" className="space-y-3.5">
          <div className="border-b border-[#E4E2EC] pb-2">
            <h2 id="active-scenarios-heading" className="text-lg font-semibold text-[#43307A]">
              Choose a Practice Case
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
            {active.map((entry) => {
              const rec = store.scenarios[entry.id];
              const draftCount = rec ? Object.keys(rec.inProgressFlags).length : 0;
              const hasAttempt = rec && rec.bestScore !== null;
              const rulesChip = extractRulesChip(entry.regulatoryBaseline);

              return (
                <article
                  key={entry.id}
                  onClick={() => onLaunchScenario(entry.id)}
                  className="group bg-white border border-[#E4E2EC] hover:border-[#6D4CC2] hover:bg-[#FAF9FF] hover:shadow-[0_4px_14px_rgba(67,48,122,0.08)] rounded-lg p-5 flex flex-col justify-between gap-4 transition-all duration-150 cursor-pointer"
                >
                  <div className="space-y-3">
                    {/* Crisp Top Metadata Row (No Duplicate Level Labels) */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="bg-[#A78BFA]/20 text-[#1E1B2E] font-semibold px-2 py-0.5 rounded whitespace-nowrap">
                          {formatDifficultyBadge(entry.difficulty)}
                        </span>
                        <span className="text-[#5B586E] font-medium">
                          {formatExperienceTag(entry.targetExperience)}
                        </span>
                      </div>
                      {rulesChip ? (
                        <span className="bg-[#F5F3FF] text-[#43307A] font-semibold px-2 py-0.5 rounded tabular-nums whitespace-nowrap">
                          {rulesChip}
                        </span>
                      ) : null}
                    </div>

                    {/* Focused Client Case Title */}
                    <h3 className="text-lg font-semibold text-[#43307A] group-hover:text-[#6D4CC2] transition-colors duration-150 leading-snug">
                      {formatCaseTitle(entry.title)}
                    </h3>

                    {/* Domains + Clean Learner Scope Copy */}
                    <div className="space-y-1 text-xs">
                      <p className="text-[#5B586E] leading-relaxed">
                        <span className="font-semibold text-[#1E1B2E]">Advice Areas:</span>{' '}
                        {entry.domains.join(' · ')}
                      </p>
                      <p className="text-[#5B586E] tabular-nums">
                        {entry.clauseCount} SOA clauses · {entry.flawCount} hidden issues
                      </p>
                    </div>
                  </div>

                  <div className="pt-3.5 border-t border-[#E4E2EC] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="text-xs space-y-0.5">
                      {hasAttempt ? (
                        <div className="flex flex-wrap items-center gap-1.5 font-medium">
                          {rec.everPassed ? (
                            <span className="inline-flex items-center gap-1 text-[#15803D] font-semibold">
                              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                              Passed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[#B45309] font-semibold">
                              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              Not Yet Passed
                            </span>
                          )}
                          <span className="text-[#E4E2EC]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#1E1B2E] font-semibold tabular-nums">
                            Best Score: {rec.bestScore}%
                          </span>
                          <span className="text-[#E4E2EC]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#5B586E] tabular-nums">
                            {rec.attemptCount} {rec.attemptCount === 1 ? 'attempt' : 'attempts'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[#5B586E]">Not yet attempted</span>
                      )}
                      {draftCount > 0 && !rec?.isSubmittedView ? (
                        <p className="text-[#B45309] font-semibold tabular-nums">
                          Draft in progress: {draftCount} {draftCount === 1 ? 'issue' : 'issues'}{' '}
                          flagged
                        </p>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onLaunchScenario(entry.id);
                      }}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#43307A] group-hover:bg-[#6D4CC2] hover:bg-[#6D4CC2] hover:-translate-y-px hover:shadow-[0_4px_12px_rgba(67,48,122,0.22)] active:translate-y-0 rounded-md transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#6D4CC2] focus-visible:outline-offset-2"
                    >
                      {draftCount > 0 && !rec?.isSubmittedView
                        ? 'Resume Practice Case'
                        : hasAttempt
                          ? 'Review / Retry Case'
                          : 'Start Practice Case'}
                      <ArrowRight
                        className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Trainer/Owner-Only Roadmap Preview (?preview=roadmap) */}
        {showRoadmapPreview && comingSoon.length > 0 ? (
          <section aria-labelledby="upcoming-scenarios-heading" className="space-y-3">
            <h2 id="upcoming-scenarios-heading" className="text-base font-semibold text-[#43307A]">
              Upcoming Expansion Roadmap (Trainer Preview)
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {comingSoon.map((entry) => (
                <article
                  key={entry.id}
                  aria-disabled="true"
                  className="bg-white/75 border border-[#E4E2EC] rounded-lg p-5 flex flex-col justify-between gap-4 opacity-85"
                >
                  <div className="space-y-2">
                    <div className="text-xs text-[#5B586E] flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#1E1B2E] bg-[#A78BFA]/20 px-2 py-0.5 rounded">
                        <Lock className="w-3.5 h-3.5 text-[#1E1B2E]" aria-hidden="true" />
                        Coming Soon
                      </span>
                      <span className="font-medium text-[#1E1B2E]">
                        {formatDifficultyBadge(entry.difficulty)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatExperienceTag(entry.targetExperience)}</span>
                    </div>
                    <h3 className="text-base font-semibold text-[#1E1B2E]">
                      {formatCaseTitle(entry.title)}
                    </h3>
                    <p className="text-xs text-[#5B586E]">{entry.domains.join(' · ')}</p>
                  </div>
                  <div className="pt-3 border-t border-[#E4E2EC] flex items-center justify-between text-xs text-[#5B586E]">
                    <span className="tabular-nums">
                      {entry.clauseCount} SOA sections · {entry.flawCount} hidden issues
                    </span>
                    <button
                      type="button"
                      disabled
                      className="px-3 py-1.5 text-xs font-medium text-[#5B586E] bg-slate-100 border border-[#E4E2EC] rounded cursor-not-allowed whitespace-nowrap"
                    >
                      Locked (v1.1)
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {/* Quiet Bottom Footer Bar: Collapsible Local Progress Utilities + Trainer Audit Stamp */}
        <footer className="mt-auto pt-4 border-t border-[#E4E2EC] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Left Side: Standalone Local Mode Collapsible Utility Toggle (Auto-hidden in SCORM mode) */}
            <div>
              {!scormActive ? (
                <button
                  type="button"
                  aria-expanded={storagePanelOpen}
                  onClick={() => {
                    setStoragePanelOpen((prev) => !prev);
                    setConfirmingReset(false);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B586E] hover:text-[#6D4CC2] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#6D4CC2] focus-visible:outline-offset-2 rounded"
                >
                  <span>Manage Saved Progress (Backup / Reset)</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-150 ${
                      storagePanelOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
              ) : null}
            </div>

            {/* Right Side: Quiet Trainer Audit Stamp */}
            <span className="text-[11px] text-[#5B586E]/75 tabular-nums select-none">
              FY2026–27 · v1.0
            </span>
          </div>

          {/* Expanded Standalone Backup / Restore / Reset Panel */}
          {!scormActive && storagePanelOpen ? (
            <div className="bg-white border border-[#E4E2EC] rounded-md p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <p className="text-xs text-[#5B586E]">
                  Progress is stored locally in this browser. Export a backup file to transfer
                  records or clear local data below.
                </p>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onExportBackup();
                      setUtilityFeedback({
                        tone: 'success',
                        message: 'Versioned JSON progress backup downloaded.',
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#43307A] bg-white border border-[#43307A] hover:bg-[#F5F3FF] hover:border-[#6D4CC2] rounded-md transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#6D4CC2] focus-visible:outline-offset-2"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    Export JSON Backup
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleFileChange}
                    className="hidden"
                    aria-label="Import JSON progress backup file"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1E1B2E] bg-white border border-[#1E1B2E]/40 hover:bg-[#F5F3FF] hover:border-[#6D4CC2] hover:text-[#43307A] rounded-md transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#6D4CC2] focus-visible:outline-offset-2"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    Restore JSON Backup
                  </button>

                  {!confirmingReset ? (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmingReset(true);
                        setUtilityFeedback(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#B91C1C] bg-white border border-[#B91C1C]/40 hover:bg-red-50 hover:border-[#B91C1C] rounded-md transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#6D4CC2] focus-visible:outline-offset-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Reset Local Progress
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-2 bg-red-50 border border-red-200 rounded-md px-2.5 py-1">
                      <span className="text-xs text-[#B91C1C] font-medium whitespace-nowrap">
                        Clear all local scores &amp; drafts?
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onResetAllProgress();
                          setConfirmingReset(false);
                          setUtilityFeedback({
                            tone: 'success',
                            message: 'All local progress and drafts have been cleared.',
                          });
                        }}
                        className="px-2.5 py-1 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-red-800 rounded transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#6D4CC2] focus-visible:outline-offset-2"
                      >
                        Confirm Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingReset(false)}
                        className="px-2 py-1 text-xs font-medium text-[#1E1B2E] hover:text-[#6D4CC2] transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#6D4CC2] rounded"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {utilityFeedback ? (
                <p
                  role="status"
                  className={`text-xs font-medium ${
                    utilityFeedback.tone === 'success' ? 'text-[#15803D]' : 'text-[#B91C1C]'
                  }`}
                >
                  {utilityFeedback.message}
                </p>
              ) : null}
            </div>
          ) : null}
        </footer>
      </div>
    </main>
  );
}
