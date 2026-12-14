import type { ClauseOutcome, ScenarioCartridge, ScoringResult } from './types.ts';

function formatOutcomeLabel(outcome: ClauseOutcome): string {
  switch (outcome) {
    case 'exact_match':
      return 'Exact Match (+20)';
    case 'imprecise_category':
      return 'Imprecise Category (+10)';
    case 'missed_flaw':
      return 'Missed Flaw (0)';
    case 'false_positive':
      return 'False Positive (-10)';
    case 'clean_cleared':
      return 'Clean Clause Cleared (0)';
  }
}

/**
 * Formats a clean, copyable plain-text / Markdown QA Review Summary for post-submission export.
 */
export function formatQaReviewSummary(
  cartridge: ScenarioCartridge,
  result: ScoringResult,
  generatedAtIso = new Date().toISOString()
): string {
  const lines: string[] = [
    `# AU Paraplanning Pre-Vet QA Review Summary`,
    `Scenario: ${cartridge.meta.title} (${cartridge.meta.id})`,
    `Difficulty: ${cartridge.meta.difficulty}`,
    `Regulatory Baseline: ${cartridge.meta.regulatoryBaseline}`,
    `Completed: ${generatedAtIso}`,
    ``,
    `## Overall Result`,
    `- Status: ${result.passed ? 'PASSED' : 'FAILED'} (Pass Gate: >= ${result.passThresholdPct}% and >= ${result.minFlawsRequiredToPass}/${result.totalFlaws} planted flaws detected)`,
    `- Final Score: ${result.scorePct}% (${result.score}/${result.maxPoints} pts)`,
    `- Planted Flaws Detected: ${result.detectedFlaws}/${result.totalFlaws} (${result.exactMatches} Exact Match, ${result.impreciseCategoryMatches} Imprecise Category, ${result.missedFlaws} Missed)`,
    `- False Positives (Decoys Flagged): ${result.falsePositives}`,
    ``,
    `## Planted Flaws & Flagged Items`,
  ];

  const noteworthy = result.evaluations.filter(
    (ev) => ev.clause.isFlaw || ev.outcome === 'false_positive'
  );

  for (const ev of noteworthy) {
    lines.push(
      `### [${ev.clause.id}] ${ev.clause.section} — ${formatOutcomeLabel(ev.outcome)}`
    );
    if (ev.clause.isFlaw) {
      lines.push(`- Severity: ${ev.clause.severity}`);
      lines.push(`- Canonical Category: ${ev.clause.flawCategory}`);
    }
    if (ev.selectedCategory) {
      lines.push(`- Your Flagged Category: ${ev.selectedCategory}`);
    }
    if (ev.learnerNote.trim()) {
      lines.push(`- Your Remediation Note: ${ev.learnerNote.trim()}`);
    }
    lines.push(`- Audit Feedback: ${ev.clause.feedback}`);
    if (ev.clause.isFlaw) {
      lines.push(`- Expected Remediation: ${ev.clause.expectedRemediation}`);
    }
    lines.push(`- Statutory Citation: ${ev.clause.citation}`);
    lines.push(``);
  }

  lines.push(`---`);
  lines.push(cartridge.meta.disclaimer);

  return lines.join('\n');
}
