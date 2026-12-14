import type { PersistedStoreV1 } from '../core/types.ts';
import { createEmptyPersistedStore, migratePersistedStore } from '../core/validation.ts';

export const STORAGE_KEY = 'au_paraplanning_prevet_qa_store_v1';
export const QUARANTINE_KEY = 'au_paraplanning_prevet_qa_quarantine_v1';

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export interface StorageLoadResult {
  store: PersistedStoreV1;
  quarantinedRaw: string | null;
  warning: string | null;
}

export function loadPersistedStore(storage?: StorageLike | null): StorageLoadResult {
  const target = storage === undefined ? getDefaultStorage() : storage;
  if (!target) {
    return { store: createEmptyPersistedStore(), quarantinedRaw: null, warning: null };
  }

  let existingQuarantine: string | null = null;
  try {
    existingQuarantine = target.getItem(QUARANTINE_KEY);
  } catch {
    existingQuarantine = null;
  }

  let raw: string | null = null;
  try {
    raw = target.getItem(STORAGE_KEY);
  } catch {
    return {
      store: createEmptyPersistedStore(),
      quarantinedRaw: existingQuarantine,
      warning: 'Browser local storage is unavailable; progress will remain in memory for this session.',
    };
  }

  if (!raw) {
    return { store: createEmptyPersistedStore(), quarantinedRaw: existingQuarantine, warning: null };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    const migrated = migratePersistedStore(parsed);
    return { store: migrated, quarantinedRaw: existingQuarantine, warning: null };
  } catch {
    // Quarantine corrupted blob and reset active store safely
    const fresh = createEmptyPersistedStore();
    try {
      target.setItem(QUARANTINE_KEY, raw);
      target.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore storage write errors during quarantine recovery
    }
    return {
      store: fresh,
      quarantinedRaw: raw,
      warning:
        'Saved local progress data was corrupted and has been safely quarantined so the simulator could reset cleanly.',
    };
  }
}

export interface StorageSaveResult {
  ok: boolean;
  error: string | null;
}

export function savePersistedStore(
  store: PersistedStoreV1,
  storage?: StorageLike | null
): StorageSaveResult {
  const target = storage === undefined ? getDefaultStorage() : storage;
  if (!target) {
    return { ok: false, error: null };
  }

  const stamped: PersistedStoreV1 = {
    ...store,
    updatedAt: new Date().toISOString(),
  };

  try {
    target.setItem(STORAGE_KEY, JSON.stringify(stamped));
    return { ok: true, error: null };
  } catch (err) {
    const isQuota =
      err instanceof Error &&
      (err.name === 'QuotaExceededError' || err.message.toLowerCase().includes('quota'));
    return {
      ok: false,
      error: isQuota
        ? 'Browser storage quota exceeded. Export a JSON backup or reset old local data.'
        : 'Unable to persist progress to browser storage.',
    };
  }
}

export function exportStoreBackupJson(store: PersistedStoreV1): string {
  return JSON.stringify(
    {
      ...store,
      updatedAt: new Date().toISOString(),
    },
    null,
    2
  );
}

export function importStoreBackupJson(
  rawJson: string,
  storage?: StorageLike | null
): { ok: true; store: PersistedStoreV1 } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    const validated = migratePersistedStore(parsed);
    const saved = savePersistedStore(validated, storage);
    if (!saved.ok && saved.error) {
      return { ok: false, error: saved.error };
    }
    return { ok: true, store: validated };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Invalid backup file: ${err.message}`
          : 'Invalid backup file format.',
    };
  }
}

export function clearQuarantineBlob(storage?: StorageLike | null): void {
  const target = storage === undefined ? getDefaultStorage() : storage;
  if (!target) return;
  try {
    target.removeItem(QUARANTINE_KEY);
  } catch {
    // No-op
  }
}

export function wipePersistedStore(storage?: StorageLike | null): PersistedStoreV1 {
  const target = storage === undefined ? getDefaultStorage() : storage;
  if (target) {
    try {
      target.removeItem(STORAGE_KEY);
      target.removeItem(QUARANTINE_KEY);
    } catch {
      // No-op
    }
  }
  return createEmptyPersistedStore();
}

/**
 * Loads initial store respecting SCORM/standalone isolation:
 * SCORM sessions never read browser localStorage to avoid cross-user leakage on shared PCs.
 */
export function loadInitialStoreForMode(
  scormActive: boolean,
  storage?: StorageLike | null
): StorageLoadResult {
  if (scormActive) {
    return { store: createEmptyPersistedStore(), quarantinedRaw: null, warning: null };
  }
  return loadPersistedStore(storage);
}

/**
 * Persists store respecting SCORM/standalone isolation:
 * SCORM sessions persist strictly via LMS cmi.suspend_data, never browser localStorage.
 */
export function saveStoreForMode(
  store: PersistedStoreV1,
  scormActive: boolean,
  storage?: StorageLike | null
): StorageSaveResult {
  if (scormActive) {
    return { ok: true, error: null };
  }
  return savePersistedStore(store, storage);
}

/**
 * Hydrates a SCORM session solely from decoded cmi.suspend_data (or a fresh store),
 * never merging browser localStorage into LMS learner records.
 */
export function hydrateScormStore(fromScorm: PersistedStoreV1 | null): PersistedStoreV1 {
  return fromScorm ?? createEmptyPersistedStore();
}
