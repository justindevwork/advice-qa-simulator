export const CARTRIDGE_SCHEMA_VERSION = '1.0' as const;
export const PERSISTENCE_SCHEMA_VERSION = 1 as const;
export const MAX_SCORM_SUSPEND_DATA_CHARS = 1499 as const;
export const MAX_SCORM_NOTE_CHARS = 60 as const;

export type FeedbackMode = 'scaffolded' | 'open';

export type ScenarioStatus = 'active' | 'coming_soon' | 'archived';

export interface ManifestScenarioEntry {
  id: string;
  file: string | null;
  title: string;
  difficulty: string;
  targetExperience: string;
  domains: string[];
  regulatoryBaseline: string;
  reviewDueDate: string;
  passThresholdPct: number;
  clauseCount: number;
  flawCount: number;
  status: ScenarioStatus;
  version: string;
}

export interface ScenarioManifest {
  manifestVersion: string;
  appTitle: string;
  schemaVersion: string;
  lastReviewedDate: string;
  nextScheduledRegulatoryCheck: string;
  canonicalFlawCategories: string[];
  scenarios: ManifestScenarioEntry[];
}

export interface ScenarioMeta {
  id: string;
  title: string;
  difficulty: string;
  targetExperience: string;
  domains: string[];
  regulatoryBaseline: string;
  reviewDueDate: string;
  passThresholdPct: number;
  disclaimer: string;
}

export interface ClientAdditionalDetail {
  label: string;
  value: string;
}

export interface ClientProfile {
  name: string;
  dob: string;
  age: number;
  employmentStatus: string;
  grossAnnualIncome: number;
  employerSG: number;
  riskProfile: string;
  healthNotes: string;
  additionalDetails?: ClientAdditionalDetail[];
}

export interface ClientGoal {
  goal: string;
  target: string;
  timeframe: string;
  priority: string;
}

export interface ScopeOfAdvice {
  inScope: string[];
  outOfScope: string[];
}

export interface BalanceSheetAsset {
  name: string;
  owner: string;
  category: string;
  value: number;
  centrelinkAssessable?: number;
  notes?: string;
}

export interface BalanceSheetLiability {
  name: string;
  owner: string;
  category: string;
  value: number;
  notes?: string;
}

export interface BalanceSheetTotals {
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  additionalTotals: Array<{ label: string; value: string }>;
}

export interface BalanceSheet {
  assets: BalanceSheetAsset[];
  liabilities: BalanceSheetLiability[];
  totals: BalanceSheetTotals;
}

export interface CashflowItem {
  label: string;
  value: string;
  notes?: string;
}

export interface ExistingInsurancePolicy {
  owner: string;
  policy: string;
  lifeCover: number;
  tpdCover: number;
  annualPremium: number;
  notes?: string;
}

export interface FactFindTab {
  adviceDate: string;
  practiceName: string;
  adviserName: string;
  householdProfile: {
    relationshipStatus: string;
    location: string;
    residencyStatus: string;
    dependants: string;
  };
  clients: ClientProfile[];
  goals: ClientGoal[];
  scopeOfAdvice: ScopeOfAdvice;
  balanceSheet: BalanceSheet;
  cashflowSummary: CashflowItem[];
  existingInsurance: ExistingInsurancePolicy[];
}

export interface RegulatoryParameter {
  parameter: string;
  value: string;
}

export interface ModellingRow {
  metric: string;
  value: string;
  notes?: string;
}

export interface ModellingSection {
  id: string;
  title: string;
  highlightFlag?: string;
  rows: ModellingRow[];
}

export interface ReconciledFeeSchedule {
  initialFeeInclGST: number;
  ongoingAnnualFeeInclGST: number;
  fundingSource: string;
  breakdownNotes: string;
}

export interface ModellingFiguresTab {
  valuationBasis: string;
  regulatoryParameters: RegulatoryParameter[];
  sections: ModellingSection[];
  feeScheduleReconciled: ReconciledFeeSchedule;
}

export interface AtoContributionHistoryRow {
  client: string;
  financialYear: string;
  concessional: number | string;
  nonConcessional: number | string;
  note: string;
}

export interface VerificationFileNote {
  date: string;
  source: string;
  detail: string;
}

export interface AdviserBriefAndFileNotesTab {
  adviserBriefSummary: string;
  atoContributionHistory: AtoContributionHistoryRow[];
  verificationFileNotes: VerificationFileNote[];
}

export interface DraftClause {
  id: string;
  section: string;
  text: string;
  isFlaw: boolean;
  severity: 'Critical' | 'High' | 'Medium' | 'Low' | 'None';
  flawCategory: string;
  expectedRemediation: string;
  feedback: string;
  citation: string;
  points: number;
}

export interface ScoringRules {
  maxPoints: number;
  passThresholdPct: number;
  minFlawsRequiredToPass: number;
  truePositiveExactMatchPoints: number;
  truePositiveWrongCategoryPoints: number;
  falsePositiveDeduction: number;
  minScore: number;
  allowUnlimitedRetries: boolean;
  flawCategories: string[];
  gradingSummary: string;
}

export interface ScenarioCartridge {
  meta: ScenarioMeta;
  crmTabs: {
    factFind: FactFindTab;
    modellingFigures: ModellingFiguresTab;
    adviserBriefAndFileNotes: AdviserBriefAndFileNotesTab;
  };
  draftClauses: DraftClause[];
  scoringRules: ScoringRules;
}

export interface LearnerClauseFlag {
  clauseId: string;
  category: string;
  note: string;
}

export type LearnerFlagsMap = Record<string, LearnerClauseFlag>;

export type ClauseOutcome =
  | 'exact_match'
  | 'imprecise_category'
  | 'missed_flaw'
  | 'false_positive'
  | 'clean_cleared';

export interface ClauseEvaluation {
  clause: DraftClause;
  flagged: boolean;
  selectedCategory: string | null;
  learnerNote: string;
  outcome: ClauseOutcome;
  pointsDelta: number;
}

export interface ScoringResult {
  scenarioId: string;
  rawPoints: number;
  score: number;
  maxPoints: number;
  scorePct: number;
  passed: boolean;
  passThresholdPct: number;
  minFlawsRequiredToPass: number;
  totalFlaws: number;
  detectedFlaws: number;
  exactMatches: number;
  impreciseCategoryMatches: number;
  missedFlaws: number;
  falsePositives: number;
  cleanCleared: number;
  flaggedCount: number;
  evaluations: ClauseEvaluation[];
}

export interface PersistedScenarioRecord {
  scenarioId: string;
  bestScore: number | null;
  everPassed: boolean;
  attemptCount: number;
  lastScore: number | null;
  lastPassed: boolean | null;
  lastSubmittedAt: string | null;
  lastSubmittedFlags: LearnerFlagsMap;
  inProgressFlags: LearnerFlagsMap;
  clearedClauseIds?: string[];
  isSubmittedView: boolean;
}

export interface PersistedStoreV1 {
  schemaVersion: 1;
  updatedAt: string;
  scenarios: Record<string, PersistedScenarioRecord>;
}

export type CompactScormFlagTuple = [string, number] | [string, number, string];

export interface CompactScormScenarioPayload {
  b: number | null; // bestScore (0..100) or null if never submitted
  p: 0 | 1;         // everPassed
  n: number;        // attemptCount
  d?: 1;            // 1 when f holds inProgressFlags (active draft)
  f: CompactScormFlagTuple[]; // [clauseId, categoryIndex, optionalBoundedNote]
}

export interface CompactScormSuspendData {
  v: 1;
  s: Record<string, CompactScormScenarioPayload>;
}

export type ResolvedRoute =
  | { kind: 'hub' }
  | { kind: 'active'; entry: ManifestScenarioEntry }
  | { kind: 'coming_soon'; entry: ManifestScenarioEntry }
  | { kind: 'archived'; entry: ManifestScenarioEntry }
  | { kind: 'invalid'; requestedId: string };
