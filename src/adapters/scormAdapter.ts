import {
  decodeScormSuspendData,
  encodeScormSuspendData,
} from '../core/scormCodec.ts';
import {
  MAX_SCORM_SUSPEND_DATA_CHARS,
  type PersistedStoreV1,
  type ScoringResult,
} from '../core/types.ts';

export interface Scorm12Api {
  LMSInitialize: (param: string) => string;
  LMSFinish: (param: string) => string;
  LMSGetValue: (element: string) => string;
  LMSSetValue: (element: string, value: string) => string;
  LMSCommit: (param: string) => string;
  LMSGetLastError?: () => string;
}

export interface WindowLike {
  API?: Scorm12Api;
  parent?: WindowLike | null;
  opener?: WindowLike | null;
}

function searchParentChain(start: WindowLike | null | undefined): Scorm12Api | null {
  let current: WindowLike | null | undefined = start;
  let attempts = 0;

  while (current && attempts < 10) {
    try {
      if (current.API && typeof current.API.LMSInitialize === 'function') {
        return current.API;
      }
      if (!current.parent || current.parent === current) {
        break;
      }
      current = current.parent;
    } catch {
      // Cross-origin frame access denied — fail safely without throwing
      break;
    }
    attempts += 1;
  }

  return null;
}

/**
 * Discovers a SCORM 1.2 API object across window, window.parent chain, and window.opener.
 * Returns null cleanly in standalone mode (GitHub Pages / local browser / headless tests).
 */
export function findScorm12Api(win?: WindowLike): Scorm12Api | null {
  const target: WindowLike | undefined =
    win ?? (typeof window !== 'undefined' ? (window as unknown as WindowLike) : undefined);

  if (!target) return null;

  const fromParents = searchParentChain(target);
  if (fromParents) return fromParents;

  try {
    if (target.opener) {
      return searchParentChain(target.opener);
    }
  } catch {
    return null;
  }

  return null;
}

export interface ScormDraftSaveReport {
  active: boolean;
  committed: boolean;
  suspendDataLength: number;
}

export interface ScormSubmissionReport {
  active: boolean;
  committed: boolean;
  reportedScore: number;
  reportedStatus: 'passed' | 'incomplete';
  suspendDataLength: number;
}

export interface ScormSession {
  readonly isAvailable: boolean;
  initialize: () => boolean;
  readSuspendData: (canonicalCategories: string[]) => PersistedStoreV1 | null;
  saveDraft: (params: {
    store: PersistedStoreV1;
    canonicalCategories: string[];
    scenarioId: string;
  }) => ScormDraftSaveReport;
  reportSubmission: (params: {
    store: PersistedStoreV1;
    canonicalCategories: string[];
    scenarioId: string;
    currentResult: ScoringResult;
  }) => ScormSubmissionReport;
  finish: () => boolean;
}

function isScormTrue(result: unknown): boolean {
  return result === true || result === 'true' || result === '1';
}

/**
 * Creates a SCORM 1.2 runtime adapter with best-score-wins LMS grade reporting
 * and strict < 1,500-character cmi.suspend_data enforcement.
 */
export function createScormSession(win?: WindowLike): ScormSession {
  const api = findScorm12Api(win);
  let initialized = false;
  let finished = false;

  const initialize = (): boolean => {
    if (!api || initialized || finished) return initialized;
    try {
      const res = api.LMSInitialize('');
      initialized = isScormTrue(res);
      return initialized;
    } catch {
      return false;
    }
  };

  const readSuspendData = (canonicalCategories: string[]): PersistedStoreV1 | null => {
    if (!api) return null;
    if (!initialized) initialize();
    if (!initialized) return null;
    try {
      const raw = api.LMSGetValue('cmi.suspend_data');
      return decodeScormSuspendData(raw, canonicalCategories);
    } catch {
      return null;
    }
  };

  const saveDraft = ({
    store,
    canonicalCategories,
    scenarioId,
  }: {
    store: PersistedStoreV1;
    canonicalCategories: string[];
    scenarioId: string;
  }): ScormDraftSaveReport => {
    const suspendData = encodeScormSuspendData(store, canonicalCategories, scenarioId);

    if (suspendData.length > MAX_SCORM_SUSPEND_DATA_CHARS) {
      throw new Error(
        `SCORM suspend_data exceeded ${MAX_SCORM_SUSPEND_DATA_CHARS} chars (${suspendData.length}).`
      );
    }

    if (!api) {
      return {
        active: false,
        committed: false,
        suspendDataLength: suspendData.length,
      };
    }

    if (!initialized) initialize();
    if (!initialized || finished) {
      return {
        active: true,
        committed: false,
        suspendDataLength: suspendData.length,
      };
    }

    try {
      const rec = store.scenarios[scenarioId];
      const existingStatus = String(api.LMSGetValue('cmi.core.lesson_status') ?? '')
        .trim()
        .toLowerCase();
      const hasPriorCompletion =
        Boolean(rec?.everPassed) ||
        (rec?.attemptCount ?? 0) > 0 ||
        existingStatus === 'passed' ||
        existingStatus === 'failed' ||
        existingStatus === 'completed';

      if (!hasPriorCompletion) {
        api.LMSSetValue('cmi.core.lesson_status', 'incomplete');
      }
      api.LMSSetValue('cmi.core.exit', 'suspend');
      api.LMSSetValue('cmi.suspend_data', suspendData);
      const committed = api.LMSCommit('');
      return {
        active: true,
        committed: isScormTrue(committed),
        suspendDataLength: suspendData.length,
      };
    } catch {
      return {
        active: true,
        committed: false,
        suspendDataLength: suspendData.length,
      };
    }
  };

  const reportSubmission = ({
    store,
    canonicalCategories,
    scenarioId,
    currentResult,
  }: {
    store: PersistedStoreV1;
    canonicalCategories: string[];
    scenarioId: string;
    currentResult: ScoringResult;
  }): ScormSubmissionReport => {
    const rec = store.scenarios[scenarioId];
    const reportedScore = rec?.bestScore ?? currentResult.scorePct;
    const reportedStatus: 'passed' | 'incomplete' =
      (rec?.everPassed ?? currentResult.passed) ? 'passed' : 'incomplete';
    const suspendData = encodeScormSuspendData(store, canonicalCategories, scenarioId);

    if (suspendData.length > MAX_SCORM_SUSPEND_DATA_CHARS) {
      throw new Error(
        `SCORM suspend_data exceeded ${MAX_SCORM_SUSPEND_DATA_CHARS} chars (${suspendData.length}).`
      );
    }

    if (!api) {
      return {
        active: false,
        committed: false,
        reportedScore,
        reportedStatus,
        suspendDataLength: suspendData.length,
      };
    }

    if (!initialized) initialize();
    if (!initialized || finished) {
      return {
        active: true,
        committed: false,
        reportedScore,
        reportedStatus,
        suspendDataLength: suspendData.length,
      };
    }

    try {
      const existingRawStr = String(api.LMSGetValue('cmi.core.score.raw') ?? '').trim();
      const existingRaw = existingRawStr === '' ? NaN : Number(existingRawStr);
      const existingStatus = String(api.LMSGetValue('cmi.core.lesson_status') ?? '')
        .trim()
        .toLowerCase();
      const finalScore = Number.isFinite(existingRaw)
        ? Math.max(existingRaw, reportedScore)
        : reportedScore;
      const finalStatus: 'passed' | 'incomplete' =
        existingStatus === 'passed' || reportedStatus === 'passed' ? 'passed' : 'incomplete';

      api.LMSSetValue('cmi.core.score.min', '0');
      api.LMSSetValue('cmi.core.score.max', '100');
      api.LMSSetValue('cmi.core.score.raw', String(finalScore));
      api.LMSSetValue('cmi.core.lesson_status', finalStatus);
      api.LMSSetValue('cmi.core.exit', 'suspend');
      api.LMSSetValue('cmi.suspend_data', suspendData);
      const committed = api.LMSCommit('');
      return {
        active: true,
        committed: isScormTrue(committed),
        reportedScore: finalScore,
        reportedStatus: finalStatus,
        suspendDataLength: suspendData.length,
      };
    } catch {
      return {
        active: true,
        committed: false,
        reportedScore,
        reportedStatus,
        suspendDataLength: suspendData.length,
      };
    }
  };

  const finish = (): boolean => {
    if (!api || !initialized || finished) return false;
    try {
      finished = true;
      const res = api.LMSFinish('');
      return isScormTrue(res);
    } catch {
      return false;
    }
  };

  return {
    get isAvailable() {
      return api !== null;
    },
    initialize,
    readSuspendData,
    saveDraft,
    reportSubmission,
    finish,
  };
}
