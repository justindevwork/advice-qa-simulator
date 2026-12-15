import type {
  ClauseEvaluation,
  FeedbackMode,
  PersistedScenarioRecord,
  ScoringResult,
} from './types.ts';

export interface FeedbackVisibility {
  /** True when all answers, missed issues, CRM audit flags, and full summary are unlocked. */
  fullRevealUnlocked: boolean;
  /** True when Attempt 2+ failed scaffolding should display section-level hints for missed issues. */
  showSectionHints: boolean;
  /** True when Attempt 3+ failed safety valve should offer an explicit Study Mode unlock button. */
  canUnlockStudyMode: boolean;
  /** Deduplicated SOA section names containing missed issues (in document order). */
  missedSections: string[];
  /** Number of submitted attempts recorded for this scenario (minimum 1 when viewing a submission). */
  attemptNumber: number;
}

/**
 * Pure progressive answer-reveal policy:
 * - `?feedback=open`, a passing score, prior pass (`everPassed`), or explicit Study Mode unlock
 *   on Attempt 3+ unlocks full audit review immediately.
 * - Failed Attempt 1: counts + feedback on learner's own flags only (hides missed issues & exact
 *   category for wrong-category flags).
 * - Failed Attempt 2: unlocks section-level hints for missed issues.
 * - Failed Attempt 3+: keeps section hints and exposes an explicit "Show Full Answer Key (Study Mode)" button.
 */
export function resolveFeedbackVisibility(params: {
  feedbackMode: FeedbackMode;
  scoringResult: ScoringResult;
  scenarioRecord: PersistedScenarioRecord | undefined;
  studyModeRevealed: boolean;
}): FeedbackVisibility {
  const { feedbackMode, scoringResult, scenarioRecord, studyModeRevealed } = params;
  const attemptNumber = Math.max(1, scenarioRecord?.attemptCount ?? 1);
  const everPassed = Boolean(scenarioRecord?.everPassed || scoringResult.passed);
  const canUnlockStudyMode = !everPassed && feedbackMode !== 'open' && attemptNumber >= 3;

  const fullRevealUnlocked =
    feedbackMode === 'open' ||
    everPassed ||
    (canUnlockStudyMode && studyModeRevealed);

  const missedSections: string[] = [];
  const seen = new Set<string>();
  for (const ev of scoringResult.evaluations) {
    if (ev.outcome === 'missed_flaw' && !seen.has(ev.clause.section)) {
      seen.add(ev.clause.section);
      missedSections.push(ev.clause.section);
    }
  }

  const showSectionHints =
    !fullRevealUnlocked && attemptNumber >= 2 && missedSections.length > 0;

  return {
    fullRevealUnlocked,
    showSectionHints,
    canUnlockStudyMode: canUnlockStudyMode && !fullRevealUnlocked,
    missedSections,
    attemptNumber,
  };
}

/**
 * Returns whether an individual clause's evaluation details should be visible under the current reveal state.
 * When `fullRevealUnlocked` is false, unflagged clauses (both `missed_flaw` and `clean_cleared`)
 * appear identically neutral so learners cannot infer which unflagged clauses contain hidden issues.
 */
export function getClauseRevealLevel(
  evaluation: ClauseEvaluation,
  fullRevealUnlocked: boolean
): 'full' | 'category_hint_only' | 'neutral_hidden' {
  if (fullRevealUnlocked) {
    return 'full';
  }
  switch (evaluation.outcome) {
    case 'exact_match':
    case 'false_positive':
      return 'full';
    case 'imprecise_category':
      return 'category_hint_only';
    case 'missed_flaw':
    case 'clean_cleared':
      return 'neutral_hidden';
  }
}
