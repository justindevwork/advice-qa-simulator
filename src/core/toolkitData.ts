export interface ToolkitCheckItem {
  text: string;
  category: string;
}

export interface ToolkitDomainChecklist {
  domain: string;
  baselineNote: string;
  checks: ToolkitCheckItem[];
}

export interface SeverityMatrixRow {
  level: 'Red — Critical' | 'Amber — High' | 'Green — Compliant';
  tone: 'critical' | 'high' | 'compliant';
  action: string;
  examples: string;
}

export const PRE_VET_TOOLKIT_DOMAINS: ToolkitDomainChecklist[] = [
  {
    domain: '1. Superannuation Caps, Balances & Fund Switches',
    baselineNote:
      'FY2026–27: Concessional (CC) cap $32,500 · Employer SG 12.0% · Non-Concessional (NCC) $130k / $390k · Transfer Balance Cap $2.1M',
    checks: [
      {
        text: 'Add mandatory 12% employer Superannuation Guarantee (SG) + salary sacrifice + personal deductible contributions and check that the total stays within the $32,500 Concessional Contributions (CC) cap.',
        category: 'Superannuation Caps & Legislation',
      },
      {
        text: 'Check the client’s 30 June 2026 Total Super Balance (TSB): it must be strictly under $500,000 to use 5-year carry-forward unused concessional caps.',
        category: 'Superannuation Caps & Legislation',
      },
      {
        text: 'Review the prior 2 financial years of Non-Concessional Contributions (NCC): a bring-forward arrangement triggered in FY2024–25 stays locked at $360,000 and does not index to $390,000.',
        category: 'Superannuation Caps & Legislation',
      },
      {
        text: 'Never recommend a 100% super rollover without checking existing internal Life, Total & Permanent Disability (TPD), or Income Protection cover and health/underwriting risks under Corporations Act s947D(2)(b).',
        category: 'Replacement of Product & Insurance Loss (s947D)',
      },
      {
        text: 'Challenge platform switches where upfront buy/sell spreads and implementation fees take years to pay back compared to a $0-switch internal pension option.',
        category: 'Replacement of Product & Insurance Loss (s947D)',
      },
    ],
  },
  {
    domain: '2. Non-Super Investments, Capital Gains Tax & Risk Profile',
    baselineNote: 'Corporations Act s961B / s961G · ITAA 1997 Div 115 · ASIC RG 175',
    checks: [
      {
        text: 'Check that every recommended super and non-super asset allocation sits within the client’s signed Risk Profile Questionnaire (RPQ) growth/defensive tolerance band.',
        category: 'Risk Profile & Asset Allocation',
      },
      {
        text: 'Check whether existing non-super funds can transfer in-specie; never model a taxable sale as $0 Capital Gains Tax (CGT) by removing and re-entering the holding as if no disposal occurred.',
        category: 'Taxation & Capital Gains (CGT)',
      },
      {
        text: 'Calculate the gross capital gain, apply the 50% CGT discount (if held over 12 months), and add the net gain to other taxable income to confirm the client’s true marginal tax rate plus 2% Medicare levy.',
        category: 'Taxation & Capital Gains (CGT)',
      },
    ],
  },
  {
    domain: '3. Retirement Phase & Centrelink Age Pension',
    baselineNote:
      'Services Australia eff. 20 Sept 2026: $499k full pension / $1,121k cut-off (Homeowner Couple)',
    checks: [
      {
        text: 'Confirm a younger spouse’s super (under age 67) stays in Accumulation to keep its Centrelink Assets & Income Test exemption; starting a Transition to Retirement (TTR) pension removes that exemption immediately.',
        category: 'Centrelink & Social Security',
      },
      {
        text: 'Cross-check 20 Sept 2026 Centrelink deeming rates (1.75% up to $110,600; 3.75% above for couples) and the 5% Account-Based Pension (ABP) statutory minimum drawdown (ages 65–74).',
        category: 'Centrelink & Social Security',
      },
      {
        text: 'Verify Age Pension qualifying dates, the 13-week early claim window, principal home exemption, and Pensioner Concession Card retention.',
        category: 'Centrelink & Social Security',
      },
    ],
  },
  {
    domain: '4. Cashflow, Liquidity, Retirement Projections & Fees',
    baselineNote: 'Corporations Act s947B / s947D / s962G / s1041H',
    checks: [
      {
        text: 'Set aside both the minimum emergency cash buffer and all confirmed short-term lump-sum goals (such as 12-month renovations) before sizing a lump-sum investment.',
        category: 'Cashflow, Liquidity & Modelling',
      },
      {
        text: 'Check retirement projections for living expenses modelled with 0% inflation (no CPI increase) and for mixing up today’s dollars (Present Value) with future dollars (Nominal Future Value) across tables and narrative.',
        category: 'Cashflow, Liquidity & Modelling',
      },
      {
        text: 'Reconcile every product fee, fee saving, initial SOA fee, and ongoing advice fee in the narrative word-for-word against the Modelling Figures tab and Engagement Letter.',
        category: 'Fee Reconciliation & Disclosure',
      },
    ],
  },
];

export const CATEGORY_SCOPE_DESCRIPTIONS: Record<string, string> = {
  'Superannuation Caps & Legislation':
    'Concessional/non-concessional caps, 12% SG math, $500k carry-forward TSB test, bring-forward rules, or preservation/TBC.',
  'Replacement of Product & Insurance Loss (s947D)':
    'Super/platform switches, cancelling existing Life/TPD/IP cover without underwriting, or weak switch payback.',
  'Taxation & Capital Gains (CGT)':
    'Unmodelled or understated CGT on disposals, 50% discount eligibility, marginal tax rates, or Medicare levy errors.',
  'Centrelink & Social Security':
    'Age Pension assets/income tests, younger-spouse super exemption vs. TTR trap, deeming rates, or claim windows.',
  'Cashflow, Liquidity & Modelling':
    'Omitted short-term cash goals, breaching emergency buffers, 0% CPI bugs, or Present Value vs. Future Value mix-ups.',
  'Risk Profile & Asset Allocation':
    'Recommended growth/defensive split falling outside the client’s signed RPQ tolerance band without consent.',
  'Fee Reconciliation & Disclosure':
    'Initial, ongoing, or product fees in the narrative contradicting Modelling Figures or the Engagement Letter.',
};

export const SEVERITY_TRIAGE_MATRIX: SeverityMatrixRow[] = [
  {
    level: 'Red — Critical',
    tone: 'critical',
    action: 'Hard stop — return the draft to the paraplanner/adviser before client issue.',
    examples:
      'ATO contribution cap breach, unverified insurance cancellation on rollover, unmodelled material CGT, Centrelink younger-spouse TTR trap, severe risk-profile mismatch, or Present Value vs. Future Value projection mislabelling.',
  },
  {
    level: 'Amber — High',
    tone: 'high',
    action: 'Mandatory fix & fee/liquidity reconciliation required before sign-off.',
    examples:
      'Omitted near-term cash goal breaching the emergency buffer, weak s947D platform switch payback without clear non-fee benefit, or mismatched template copy-paste fee figures.',
  },
  {
    level: 'Green — Compliant',
    tone: 'compliant',
    action: 'Compliant clause — leave unflagged (flagging compliant clauses deducts 10 points).',
    examples:
      'Verified scope exclusions, accurate SG/offset/drawdown calculations, reconciled fee tables, and accurate legislative rate disclosures.',
  },
];
