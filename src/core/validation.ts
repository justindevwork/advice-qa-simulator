import {
  CARTRIDGE_SCHEMA_VERSION,
  PERSISTENCE_SCHEMA_VERSION,
  type LearnerFlagsMap,
  type ManifestScenarioEntry,
  type PersistedScenarioRecord,
  type PersistedStoreV1,
  type ScenarioCartridge,
  type ScenarioManifest,
} from './types.ts';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateManifest(input: unknown): ScenarioManifest {
  if (!isRecord(input)) {
    throw new Error('Manifest payload is not a JSON object.');
  }
  if (input.schemaVersion !== CARTRIDGE_SCHEMA_VERSION) {
    throw new Error(
      `Unsupported manifest schemaVersion "${String(input.schemaVersion)}". Expected "${CARTRIDGE_SCHEMA_VERSION}".`
    );
  }
  if (typeof input.appTitle !== 'string' || !Array.isArray(input.scenarios)) {
    throw new Error('Manifest missing required appTitle or scenarios array.');
  }
  if (!Array.isArray(input.canonicalFlawCategories) || input.canonicalFlawCategories.length === 0) {
    throw new Error('Manifest missing canonicalFlawCategories.');
  }

  for (const item of input.scenarios) {
    if (!isRecord(item) || typeof item.id !== 'string' || typeof item.title !== 'string') {
      throw new Error('Manifest contains an invalid scenario entry.');
    }
    if (item.status !== 'active' && item.status !== 'coming_soon' && item.status !== 'archived') {
      throw new Error(`Manifest scenario "${item.id}" has invalid status "${String(item.status)}".`);
    }
  }

  return input as unknown as ScenarioManifest;
}

export function validateScenarioCartridge(
  input: unknown,
  expectedEntry?: ManifestScenarioEntry
): ScenarioCartridge {
  if (!isRecord(input)) {
    throw new Error('Scenario cartridge payload is not a JSON object.');
  }
  if (!isRecord(input.meta) || typeof input.meta.id !== 'string' || typeof input.meta.title !== 'string') {
    throw new Error('Scenario cartridge missing required meta fields.');
  }
  if (expectedEntry && input.meta.id !== expectedEntry.id) {
    throw new Error(
      `Scenario cartridge id mismatch: expected "${expectedEntry.id}", got "${input.meta.id}".`
    );
  }
  if (
    !isRecord(input.crmTabs) ||
    !isRecord(input.crmTabs.factFind) ||
    !isRecord(input.crmTabs.modellingFigures) ||
    !isRecord(input.crmTabs.adviserBriefAndFileNotes)
  ) {
    throw new Error(`Scenario "${input.meta.id}" missing required crmTabs structure.`);
  }
  if (!Array.isArray(input.draftClauses) || input.draftClauses.length === 0) {
    throw new Error(`Scenario "${input.meta.id}" missing draftClauses.`);
  }
  if (!isRecord(input.scoringRules) || !Array.isArray(input.scoringRules.flawCategories)) {
    throw new Error(`Scenario "${input.meta.id}" missing scoringRules.`);
  }

  for (const clause of input.draftClauses) {
    if (
      !isRecord(clause) ||
      typeof clause.id !== 'string' ||
      typeof clause.text !== 'string' ||
      typeof clause.isFlaw !== 'boolean'
    ) {
      throw new Error(`Scenario "${input.meta.id}" contains an invalid draftClause.`);
    }
  }

  return input as unknown as ScenarioCartridge;
}

export function createEmptyPersistedStore(nowIso = new Date().toISOString()): PersistedStoreV1 {
  return {
    schemaVersion: PERSISTENCE_SCHEMA_VERSION,
    updatedAt: nowIso,
    scenarios: {},
  };
}

export function createDefaultScenarioRecord(scenarioId: string): PersistedScenarioRecord {
  return {
    scenarioId,
    bestScore: null,
    everPassed: false,
    attemptCount: 0,
    lastScore: null,
    lastPassed: null,
    lastSubmittedAt: null,
    lastSubmittedFlags: {},
    inProgressFlags: {},
    clearedClauseIds: [],
    isSubmittedView: false,
  };
}

function sanitizeClearedClauseIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item.trim().length > 0 && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

function sanitizeFlagsMap(raw: unknown): LearnerFlagsMap {
  if (!isRecord(raw)) return {};
  const clean: LearnerFlagsMap = {};
  for (const [clauseId, entry] of Object.entries(raw)) {
    if (!isRecord(entry)) continue;
    const category = typeof entry.category === 'string' ? entry.category.trim() : '';
    if (!category) continue;
    clean[clauseId] = {
      clauseId,
      category,
      note: typeof entry.note === 'string' ? entry.note.slice(0, 2000) : '',
    };
  }
  return clean;
}

function clampScore(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Validates and deterministically migrates persisted storage or JSON backups to schemaVersion 1.
 * Throws if payload is structurally corrupted so the adapter can quarantine the raw blob.
 */
export function migratePersistedStore(input: unknown): PersistedStoreV1 {
  if (!isRecord(input)) {
    throw new Error('Persisted state is not an object.');
  }

  const version = input.schemaVersion;
  if (version !== PERSISTENCE_SCHEMA_VERSION) {
    throw new Error(`Unsupported persisted schemaVersion: ${String(version)}`);
  }

  if (!isRecord(input.scenarios)) {
    throw new Error('Persisted state missing scenarios map.');
  }

  const scenarios: Record<string, PersistedScenarioRecord> = {};
  for (const [id, rawRec] of Object.entries(input.scenarios)) {
    if (!isRecord(rawRec)) continue;
    const bestScore = clampScore(rawRec.bestScore);
    const lastScore = clampScore(rawRec.lastScore);
    const attemptCount =
      typeof rawRec.attemptCount === 'number' && Number.isFinite(rawRec.attemptCount)
        ? Math.max(0, Math.floor(rawRec.attemptCount))
        : 0;
    scenarios[id] = {
      scenarioId: typeof rawRec.scenarioId === 'string' ? rawRec.scenarioId : id,
      bestScore,
      everPassed: Boolean(rawRec.everPassed),
      attemptCount,
      lastScore,
      lastPassed: typeof rawRec.lastPassed === 'boolean' ? rawRec.lastPassed : null,
      lastSubmittedAt: typeof rawRec.lastSubmittedAt === 'string' ? rawRec.lastSubmittedAt : null,
      lastSubmittedFlags: sanitizeFlagsMap(rawRec.lastSubmittedFlags),
      inProgressFlags: sanitizeFlagsMap(rawRec.inProgressFlags),
      clearedClauseIds: sanitizeClearedClauseIds(rawRec.clearedClauseIds),
      isSubmittedView: Boolean(rawRec.isSubmittedView),
    };
  }

  return {
    schemaVersion: PERSISTENCE_SCHEMA_VERSION,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : new Date().toISOString(),
    scenarios,
  };
}

export function formatAudCurrency(amount: number): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-AU', {
    maximumFractionDigits: 0,
  });
  return amount < 0 ? `-$${formatted}` : `$${formatted}`;
}
