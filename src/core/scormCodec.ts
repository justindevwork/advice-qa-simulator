import {
  MAX_SCORM_NOTE_CHARS,
  MAX_SCORM_SUSPEND_DATA_CHARS,
  PERSISTENCE_SCHEMA_VERSION,
  type CompactScormFlagTuple,
  type CompactScormScenarioPayload,
  type CompactScormSuspendData,
  type LearnerFlagsMap,
  type PersistedScenarioRecord,
  type PersistedStoreV1,
} from './types.ts';
import { createDefaultScenarioRecord, createEmptyPersistedStore } from './validation.ts';

function encodeFlagsCompact(
  flags: LearnerFlagsMap,
  canonicalCategories: string[],
  includeNotes = true
): CompactScormFlagTuple[] {
  const pairs: CompactScormFlagTuple[] = [];
  for (const [clauseId, flag] of Object.entries(flags)) {
    const idx = canonicalCategories.indexOf(flag.category);
    if (idx < 0) continue;
    const trimmedNote = includeNotes ? flag.note.trim().slice(0, MAX_SCORM_NOTE_CHARS) : '';
    if (trimmedNote.length > 0) {
      pairs.push([clauseId, idx, trimmedNote]);
    } else {
      pairs.push([clauseId, idx]);
    }
  }
  return pairs;
}

function stripNotesFromTuples(tuples: CompactScormFlagTuple[]): CompactScormFlagTuple[] {
  return tuples.map(([clauseId, idx]) => [clauseId, idx]);
}

/**
 * Encodes persisted progress into a compact JSON string strictly under 1,500 chars
 * (well under SCORM 1.2's 4,096-character cmi.suspend_data cap).
 * Preserves active drafts (`d: 1`), integer category indices, and bounded short notes
 * (<= 60 chars per flag) with a deterministic size-guard fallback chain.
 */
export function encodeScormSuspendData(
  store: PersistedStoreV1,
  canonicalCategories: string[],
  activeScenarioId?: string
): string {
  const payload: CompactScormSuspendData = {
    v: PERSISTENCE_SCHEMA_VERSION,
    s: {},
  };

  for (const [id, rec] of Object.entries(store.scenarios)) {
    const hasInProgress = Object.keys(rec.inProgressFlags).length > 0;
    const hasSubmitted = Object.keys(rec.lastSubmittedFlags).length > 0;
    if (rec.bestScore === null && rec.attemptCount === 0 && !hasSubmitted && !hasInProgress) {
      continue;
    }

    const isDraftActive = hasInProgress && !rec.isSubmittedView;
    const sourceFlags = isDraftActive ? rec.inProgressFlags : rec.lastSubmittedFlags;

    const entry: CompactScormScenarioPayload = {
      b: rec.bestScore,
      p: rec.everPassed ? 1 : 0,
      n: rec.attemptCount,
      f: encodeFlagsCompact(sourceFlags, canonicalCategories, true),
    };
    if (isDraftActive) {
      entry.d = 1;
    }
    payload.s[id] = entry;
  }

  let serialized = JSON.stringify(payload);
  if (serialized.length <= MAX_SCORM_SUSPEND_DATA_CHARS) {
    return serialized;
  }

  // Deterministic size-guard fallback 1: strip notes from non-active scenarios first
  for (const id of Object.keys(payload.s)) {
    if (id !== activeScenarioId) {
      payload.s[id].f = stripNotesFromTuples(payload.s[id].f);
    }
  }
  serialized = JSON.stringify(payload);
  if (serialized.length <= MAX_SCORM_SUSPEND_DATA_CHARS) {
    return serialized;
  }

  // Deterministic size-guard fallback 2: strip notes from active scenario (keep all flags & categories)
  for (const id of Object.keys(payload.s)) {
    payload.s[id].f = stripNotesFromTuples(payload.s[id].f);
  }
  serialized = JSON.stringify(payload);
  if (serialized.length <= MAX_SCORM_SUSPEND_DATA_CHARS) {
    return serialized;
  }

  // Deterministic size-guard fallback 3: strip flag arrays from non-active scenarios
  for (const id of Object.keys(payload.s)) {
    if (id !== activeScenarioId) {
      payload.s[id].f = [];
      delete payload.s[id].d;
    }
  }
  serialized = JSON.stringify(payload);
  if (serialized.length <= MAX_SCORM_SUSPEND_DATA_CHARS) {
    return serialized;
  }

  // Deterministic size-guard fallback 4: strip flag array on active scenario too, preserving scores/status
  for (const id of Object.keys(payload.s)) {
    payload.s[id].f = [];
    delete payload.s[id].d;
  }
  serialized = JSON.stringify(payload);
  return serialized.slice(0, MAX_SCORM_SUSPEND_DATA_CHARS);
}

/**
 * Decodes compact SCORM 1.2 suspend_data back into a PersistedStoreV1 structure.
 * Restores active drafts (`d: 1`) directly into `inProgressFlags` and backwards-compatibly
 * decodes legacy v1 payloads without `d` or notes into `lastSubmittedFlags`.
 * Returns null if empty or malformed.
 */
export function decodeScormSuspendData(
  raw: string | null | undefined,
  canonicalCategories: string[]
): PersistedStoreV1 | null {
  if (!raw || typeof raw !== 'string' || raw.trim().length === 0) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<CompactScormSuspendData>;
    if (!parsed || parsed.v !== PERSISTENCE_SCHEMA_VERSION || typeof parsed.s !== 'object' || !parsed.s) {
      return null;
    }

    const store = createEmptyPersistedStore();
    for (const [id, entry] of Object.entries(parsed.s)) {
      const compact = entry as Partial<CompactScormScenarioPayload>;
      if (!compact || typeof compact !== 'object') continue;
      const flags: LearnerFlagsMap = {};
      if (Array.isArray(compact.f)) {
        for (const tuple of compact.f) {
          if (Array.isArray(tuple) && typeof tuple[0] === 'string' && typeof tuple[1] === 'number') {
            const cat = canonicalCategories[tuple[1]];
            if (cat) {
              const note =
                typeof tuple[2] === 'string' ? tuple[2].slice(0, MAX_SCORM_NOTE_CHARS) : '';
              flags[tuple[0]] = { clauseId: tuple[0], category: cat, note };
            }
          }
        }
      }

      const attemptCount = typeof compact.n === 'number' ? Math.max(0, Math.floor(compact.n)) : 0;
      const bestScore =
        typeof compact.b === 'number' && (attemptCount > 0 || compact.d !== 1)
          ? Math.max(0, Math.min(100, Math.round(compact.b)))
          : null;
      const isDraft = compact.d === 1;

      const rec: PersistedScenarioRecord = {
        ...createDefaultScenarioRecord(id),
        bestScore,
        everPassed: compact.p === 1,
        attemptCount,
        inProgressFlags: isDraft ? flags : {},
        lastSubmittedFlags: isDraft ? {} : flags,
        isSubmittedView: false,
      };
      store.scenarios[id] = rec;
    }
    return store;
  } catch {
    return null;
  }
}

/**
 * Merges SCORM suspend_data store into local store keeping the highest bestScore & everPassed.
 */
export function mergePersistedStores(
  localStore: PersistedStoreV1,
  scormStore: PersistedStoreV1 | null
): PersistedStoreV1 {
  if (!scormStore) return localStore;

  const merged: PersistedStoreV1 = {
    schemaVersion: PERSISTENCE_SCHEMA_VERSION,
    updatedAt: localStore.updatedAt,
    scenarios: { ...localStore.scenarios },
  };

  for (const [id, scormRec] of Object.entries(scormStore.scenarios)) {
    const localRec = merged.scenarios[id];
    if (!localRec) {
      merged.scenarios[id] = scormRec;
      continue;
    }
    const bestScore =
      localRec.bestScore === null
        ? scormRec.bestScore
        : scormRec.bestScore === null
          ? localRec.bestScore
          : Math.max(localRec.bestScore, scormRec.bestScore);

    merged.scenarios[id] = {
      ...localRec,
      bestScore,
      everPassed: localRec.everPassed || scormRec.everPassed,
      attemptCount: Math.max(localRec.attemptCount, scormRec.attemptCount),
      lastSubmittedFlags:
        Object.keys(localRec.lastSubmittedFlags).length > 0
          ? localRec.lastSubmittedFlags
          : scormRec.lastSubmittedFlags,
    };
  }

  return merged;
}
