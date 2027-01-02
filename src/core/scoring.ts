import type {
  ClauseEvaluation,
  ClauseOutcome,
  LearnerFlagsMap,
  PersistedScenarioRecord,
  ScenarioCartridge,
  ScoringResult,
} from './types.ts';
import { createDefaultScenarioRecord } from './validation.ts';

/**
 * Deterministic anti-gaming scoring engine:
 * - Exact-match True Positive (isFlaw && flagged && exact category): +20 pts
 * - Imprecise-category True Positive (isFlaw && flagged && wrong category): +10 pts (counts as detected flaw)
 * - False Positive (clean decoy flagged): -10 pts
 * - Floor: 0 (never negative) | Cap: maxPoints (100)
 * - Pass Gate: scorePct >= passThresholdPct (80%) AND detectedFlaws >= minFlawsRequiredToPass (4)
 */
export function evaluateAttempt(
  cartridge: ScenarioCartridge,
  flags: LearnerFlagsMap
): ScoringResult {
  const { draftClauses, scoringRules, meta } = cartridge;

  let rawPoints = 0;
  let totalFlaws = 0;
  let detectedFlaws = 0;
  let exactMatches = 0;
  let impreciseCategoryMatches = 0;
  let missedFlaws = 0;
  let falsePositives = 0;
  let cleanCleared = 0;
  let flaggedCount = 0;

  const evaluations: ClauseEvaluation[] = draftClauses.map((clause) => {
    const flag = flags[clause.id];
    const isFlagged = Boolean(flag && flag.category.trim().length > 0);
    if (isFlagged) flaggedCount += 1;

    let outcome: ClauseOutcome;
    let pointsDelta = 0;

    if (clause.isFlaw) {
      totalFlaws += 1;
      if (isFlagged) {
        detectedFlaws += 1;
        if (flag.category === clause.flawCategory) {
          outcome = 'exact_match';
          pointsDelta = scoringRules.truePositiveExactMatchPoints;
          exactMatches += 1;
        } else {
          outcome = 'imprecise_category';
          pointsDelta = scoringRules.truePositiveWrongCategoryPoints;
          impreciseCategoryMatches += 1;
        }
      } else {
        outcome = 'missed_flaw';
        pointsDelta = 0;
        missedFlaws += 1;
      }
    } else {
      if (isFlagged) {
        outcome = 'false_positive';
        pointsDelta = -Math.abs(scoringRules.falsePositiveDeduction);
        falsePositives += 1;
      } else {
        outcome = 'clean_cleared';
        pointsDelta = 0;
        cleanCleared += 1;
      }
    }

    rawPoints += pointsDelta;

    return {
      clause,
      flagged: isFlagged,
      selectedCategory: isFlagged ? flag.category : null,
      learnerNote: isFlagged ? flag.note : '',
      outcome,
      pointsDelta,
    };
  });

  const score = Math.max(scoringRules.minScore, Math.min(scoringRules.maxPoints, rawPoints));
  const scorePct =
    scoringRules.maxPoints > 0 ? Math.round((score / scoringRules.maxPoints) * 100) : 0;
  const passed =
    scorePct >= scoringRules.passThresholdPct &&
    detectedFlaws >= scoringRules.minFlawsRequiredToPass;

  return {
    scenarioId: meta.id,
    rawPoints,
    score,
    maxPoints: scoringRules.maxPoints,
    scorePct,
    passed,
    passThresholdPct: scoringRules.passThresholdPct,
    minFlawsRequiredToPass: scoringRules.minFlawsRequiredToPass,
    totalFlaws,
    detectedFlaws,
    exactMatches,
    impreciseCategoryMatches,
    missedFlaws,
    falsePositives,
    cleanCleared,
    flaggedCount,
    evaluations,
  };
}

/**
 * Merges a newly submitted attempt into a persisted scenario record using best-score-wins retention
 * (confirmed Phase 1 decision: never downgrade bestScore or everPassed on subsequent retries).
 */
export function recordSubmittedAttempt(
  existing: PersistedScenarioRecord | undefined,
  result: ScoringResult,
  submittedFlags: LearnerFlagsMap,
  submittedAtIso = new Date().toISOString()
): PersistedScenarioRecord {
  const base = existing ?? createDefaultScenarioRecord(result.scenarioId);
  const nextBestScore =
    base.bestScore === null ? result.scorePct : Math.max(base.bestScore, result.scorePct);
  const nextEverPassed = base.everPassed || result.passed;

  return {
    scenarioId: result.scenarioId,
    bestScore: nextBestScore,
    everPassed: nextEverPassed,
    attemptCount: base.attemptCount + 1,
    lastScore: result.scorePct,
    lastPassed: result.passed,
    lastSubmittedAt: submittedAtIso,
    lastSubmittedFlags: { ...submittedFlags },
    inProgressFlags: {},
    clearedClauseIds: [],
    isSubmittedView: true,
  };
}

/**
 * Resets an active attempt for unlimited practice retry while preserving bestScore, everPassed,
 * and attemptCount. Pass `{ preserveLastSubmittedFlags: true }` for "Revise & Retry" so learners
 * can refine prior flags and return notes instead of retyping from scratch.
 */
export function resetScenarioForRetry(
  existing: PersistedScenarioRecord | undefined,
  scenarioId: string,
  options?: { preserveLastSubmittedFlags?: boolean }
): PersistedScenarioRecord {
  const base = existing ?? createDefaultScenarioRecord(scenarioId);
  const nextInProgress: LearnerFlagsMap = {};
  if (options?.preserveLastSubmittedFlags) {
    for (const [clauseId, flag] of Object.entries(base.lastSubmittedFlags)) {
      nextInProgress[clauseId] = { ...flag };
    }
  }
  return {
    ...base,
    inProgressFlags: nextInProgress,
    clearedClauseIds: [],
    isSubmittedView: false,
  };
}
