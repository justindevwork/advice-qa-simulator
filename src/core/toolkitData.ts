export interface ToolkitDomainChecklist {
  domain: string;
  baselineNote: string;
  checks: string[];
}

export interface SeverityMatrixRow {
  level: 'Red — Critical' | 'Amber — High' | 'Green — Compliant';
  tone: 'critical' | 'high' | 'compliant';
  action: string;
  examples: string;
}

export const PRE_VET_TOOLKIT_DOMAINS: ToolkitDomainChecklist[] = [
  {
    domain: '1. Superannuation Caps, TSB & Product Replacement (s947D)',
    baselineNote: 'FY2026–27: $32,500 CC cap · 12.0% SG · $130k/$390k NCC · $2.1M TBC',
    checks: [
      'Sum mandatory 12% employer SG + salary sacrifice + personal deductible contributions against the $32,500 CC cap.',
      'Verify 30 June 2026 Total Super Balance (< $500,000 strictly required for 5-year carry-forward unused CC).',
      'Check prior 2 financial years of NCCs: an active bring-forward triggered in FY2024–25 stays locked at $360,000 (does NOT index to $390,000).',
      'Never recommend a 100% super rollover without verifying existing internal Life/TPD/IP cover and underwriting health risks under s947D(2)(b).',
      'Challenge platform switches where upfront spreads + implementation fees create weak multi-year payback against $0 internal pension options.',
    ],
  },
  {
    domain: '2. Non-Super Investments, CGT & Risk Profile Alignment',
    baselineNote: 'Corporations Act s961B / s961G · ITAA 1997 Div 115 · ASIC RG 175',
    checks: [
      'Reconcile every recommended super and non-super asset allocation directly against signed client RPQ tolerance bands.',
      'Verify whether existing non-super funds can transfer in-specie; never model a taxable disposal as $0 CGT by deleting/recreating holdings.',
      'Calculate gross gain, 50% CGT discount (>12 months), and add net gain to other taxable income to confirm true marginal tax bracket + 2% Medicare levy.',
    ],
  },
  {
    domain: '3. Retirement Phase & Centrelink Age Pension',
    baselineNote: 'Services Australia eff. 20 Sept 2026: $499k full / $1,121k cut-off (Homeowner Couple)',
    checks: [
      'Confirm younger-spouse superannuation (< age 67) remains in Accumulation to preserve its Centrelink Assets & Income Test exemption; commencing a TTR immediately removes the exemption.',
      'Cross-check 20 Sept 2026 deeming thresholds (1.75% up to $110,600; 3.75% above for couples) and 5% ABP statutory minimum drawdown (ages 65–74).',
      'Verify Age Pension eligibility dates, 13-week early claim window, principal home exemption, and Pensioner Concession Card retention.',
    ],
  },
  {
    domain: '4. Cashflow, Liquidity, Longevity Modelling & Fees',
    baselineNote: 'Corporations Act s947B / s947D / s962G / s1041H',
    checks: [
      'Subtract BOTH the emergency cash floor AND all confirmed short-term lump-sum goals (e.g. 12-month renovations) before sizing lump-sum investments.',
      'Audit retirement projections for 0% CPI expense bugs and PV vs. nominal FV mislabelling across tables and SOA narrative.',
      'Reconcile every product fee, saving figure, initial SOA fee, and ongoing advice fee in the narrative word-for-word against Modelling Figures and Engagement Letter.',
    ],
  },
];

export const SEVERITY_TRIAGE_MATRIX: SeverityMatrixRow[] = [
  {
    level: 'Red — Critical',
    tone: 'critical',
    action: 'Hard stop — return draft to paraplanner/adviser before client issue.',
    examples:
      'ATO contribution cap breach, unverified insurance cancellation on rollover, unmodelled material CGT, Centrelink younger-spouse TTR trap, severe risk-profile mismatch, or PV/FV projection mislabelling.',
  },
  {
    level: 'Amber — High',
    tone: 'high',
    action: 'Mandatory remediation & fee/liquidity reconciliation prior to sign-off.',
    examples:
      'Omitted near-term cash goal breaching emergency buffer, weak s947D platform switch payback without substantiated non-fee benefit, or contradictory template copy-paste fee figures.',
  },
  {
    level: 'Green — Compliant',
    tone: 'compliant',
    action: 'Clear clause — do not flag (flagging compliant clauses deducts 10 points).',
    examples:
      'Verified scope exclusions, mathematically accurate SG/offset/drawdown clauses, reconciled fee tables, and accurate statutory baseline disclosures.',
  },
];
