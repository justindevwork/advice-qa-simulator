import type { ClauseOutcome, ScenarioCartridge, ScoringResult } from './types.ts';

function formatOutcomeLabel(outcome: ClauseOutcome): string {
  switch (outcome) {
    case 'exact_match':
      return 'Correct Flag (+20)';
    case 'imprecise_category':
      return 'Issue Found — Wrong Category (+10)';
    case 'missed_flaw':
      return 'Missed Issue (0)';
    case 'false_positive':
      return 'Incorrect Flag (-10)';
    case 'clean_cleared':
      return 'Compliant — Cleared';
  }
}

export interface FormatQaReviewSummaryOptions {
  generatedAtIso?: string;
  fullRevealUnlocked?: boolean;
}

/**
 * Formats a clean, copyable plain-text / Markdown QA Review Summary for post-submission export.
 * Respects progressive answer-reveal gating so unfound issues and wrong-category answers
 * are never leaked via the clipboard before full review is unlocked.
 */
export function formatQaReviewSummary(
  cartridge: ScenarioCartridge,
  result: ScoringResult,
  optionsOrIso: string | FormatQaReviewSummaryOptions = {}
): string {
  const options: FormatQaReviewSummaryOptions =
    typeof optionsOrIso === 'string' ? { generatedAtIso: optionsOrIso } : optionsOrIso;
  const generatedAtIso = options.generatedAtIso ?? new Date().toISOString();
  const fullRevealUnlocked = options.fullRevealUnlocked ?? true;

  const lines: string[] = [
    `# PlanCheck — Paraplanning QA Review Summary`,
    `Scenario: ${cartridge.meta.title} (${cartridge.meta.id})`,
    `Difficulty: ${cartridge.meta.difficulty}`,
    `Regulatory Baseline: ${cartridge.meta.regulatoryBaseline}`,
    `Completed: ${generatedAtIso}`,
    ``,
    `## Overall Result`,
    `- Status: ${result.passed ? 'PASSED' : 'NOT YET PASSED'} (Pass requirement: >= ${result.passThresholdPct}% and >= ${result.minFlawsRequiredToPass}/${result.totalFlaws} compliance issues detected)`,
    `- Final Score: ${result.scorePct}% (${result.score}/${result.maxPoints} pts)`,
    `- Compliance Issues Detected: ${result.detectedFlaws}/${result.totalFlaws} (${result.exactMatches} Correct Flags, ${result.impreciseCategoryMatches} Wrong Category, ${result.missedFlaws} Missed)`,
    `- Incorrect Flags (Compliant Clauses Flagged): ${result.falsePositives}`,
    ``,
    fullRevealUnlocked
      ? `## Compliance Issues & Flagged Items`
      : `## Your Flagged Items (Progressive Review)`,
  ];

  const noteworthy = fullRevealUnlocked
    ? result.evaluations.filter((ev) => ev.clause.isFlaw || ev.outcome === 'false_positive')
    : result.evaluations.filter((ev) => ev.flagged);

  for (const ev of noteworthy) {
    lines.push(
      `### [${ev.clause.id}] ${ev.clause.section} — ${formatOutcomeLabel(ev.outcome)}`
    );
    if (!fullRevealUnlocked && ev.outcome === 'imprecise_category') {
      if (ev.selectedCategory) {
        lines.push(`- Your Flagged Category: ${ev.selectedCategory}`);
      }
      if (ev.learnerNote.trim()) {
        lines.push(`- Your Return Note: ${ev.learnerNote.trim()}`);
      }
      lines.push(
        `- Guidance: You spotted a real compliance issue here, but the category is not the best fit. Re-check the QA Job Aid and select a more accurate category on your next attempt.`
      );
      lines.push(``);
      continue;
    }

    if (ev.clause.isFlaw) {
      lines.push(`- Severity: ${ev.clause.severity}`);
      lines.push(`- Correct Category: ${ev.clause.flawCategory}`);
    }
    if (ev.selectedCategory) {
      lines.push(`- Your Flagged Category: ${ev.selectedCategory}`);
    }
    if (ev.learnerNote.trim()) {
      lines.push(`- Your Return Note: ${ev.learnerNote.trim()}`);
    }
    lines.push(`- Audit Feedback: ${ev.clause.feedback}`);
    if (ev.clause.isFlaw) {
      lines.push(`- Expected Remediation: ${ev.clause.expectedRemediation}`);
    }
    lines.push(`- Statutory Citation: ${ev.clause.citation}`);
    lines.push(``);
  }

  if (!fullRevealUnlocked && result.missedFlaws > 0) {
    lines.push(
      `- Unflagged Compliance Issues Remaining: ${result.missedFlaws} (details unlock once you pass or enable Study Mode on Attempt 3+).`
    );
    lines.push(``);
  }

  lines.push(`---`);
  lines.push(cartridge.meta.disclaimer);

  return lines.join('\n');
}
