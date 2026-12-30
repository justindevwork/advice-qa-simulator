import fs from 'node:fs';
import path from 'node:path';
import {
  createScormSession,
  type Scorm12Api,
  type WindowLike,
} from '../src/adapters/scormAdapter.ts';
import {
  hydrateScormStore,
  loadInitialStoreForMode,
  savePersistedStore,
  saveStoreForMode,
  STORAGE_KEY,
  type StorageLike,
} from '../src/adapters/storageAdapter.ts';
import { getClauseRevealLevel, resolveFeedbackVisibility } from '../src/core/feedbackPolicy.ts';
import {
  isScormSingleActivityLocked,
  parseFeedbackModeFromSearch,
} from '../src/core/routing.ts';
import { evaluateAttempt, recordSubmittedAttempt } from '../src/core/scoring.ts';
import { formatQaReviewSummary } from '../src/core/summaryFormatter.ts';
import {
  MAX_SCORM_NOTE_CHARS,
  MAX_SCORM_SUSPEND_DATA_CHARS,
  type LearnerFlagsMap,
  type ScenarioCartridge,
  type ScenarioManifest,
} from '../src/core/types.ts';
import {
  createDefaultScenarioRecord,
  createEmptyPersistedStore,
  validateManifest,
  validateScenarioCartridge,
} from '../src/core/validation.ts';

interface RegressionResult {
  id: string;
  label: string;
  passed: boolean;
  detail?: string;
}

function assert(condition: unknown, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

function loadScenarioFixtures(): { manifest: ScenarioManifest; case01: ScenarioCartridge } {
  const scenariosDir = path.resolve(process.cwd(), 'public/scenarios');
  const manifest = validateManifest(
    JSON.parse(fs.readFileSync(path.join(scenariosDir, 'manifest.json'), 'utf-8'))
  );
  const case01Entry = manifest.scenarios.find((s) => s.id === 'case-01');
  assert(case01Entry, 'manifest.json must include case-01');
  const case01 = validateScenarioCartridge(
    JSON.parse(fs.readFileSync(path.join(scenariosDir, 'case-01.json'), 'utf-8')),
    case01Entry
  );
  return { manifest, case01 };
}

function runPhase3Regressions(): void {
  const { manifest, case01 } = loadScenarioFixtures();

  const tests: Array<{ id: string; label: string; fn: () => void }> = [
    {
      id: 'REG-01',
      label: 'Single-SCO Hub lock activates strictly for SCORM + non-empty ?scenario=<id>',
      fn: () => {
        assert(isScormSingleActivityLocked(true, 'case-01') === true, 'SCORM + case-01 must lock');
        assert(isScormSingleActivityLocked(true, 'case-02') === true, 'SCORM + case-02 must lock');
        assert(isScormSingleActivityLocked(true, null) === false, 'SCORM Hub must remain unlocked');
        assert(isScormSingleActivityLocked(true, '   ') === false, 'Whitespace param must not lock');
        assert(isScormSingleActivityLocked(false, 'case-01') === false, 'Standalone mode must not lock');
      },
    },
    {
      id: 'REG-02',
      label: 'SCORM mode never reads or writes browser localStorage (shared-PC isolation)',
      fn: () => {
        const storageMap = new Map<string, string>();
        const otherUserStore = createEmptyPersistedStore();
        otherUserStore.scenarios['case-01'] = {
          ...createDefaultScenarioRecord('case-01'),
          bestScore: 100,
          everPassed: true,
          attemptCount: 2,
          inProgressFlags: {
            'c1-04': { clauseId: 'c1-04', category: 'Superannuation Caps & Legislation', note: 'Prior user draft' },
          },
        };
        storageMap.set(STORAGE_KEY, JSON.stringify(otherUserStore));

        let getCount = 0;
        let setCount = 0;
        let removeCount = 0;
        const spyStorage: StorageLike = {
          getItem: (key) => {
            getCount += 1;
            return storageMap.get(key) ?? null;
          },
          setItem: (key, value) => {
            setCount += 1;
            storageMap.set(key, value);
          },
          removeItem: (key) => {
            removeCount += 1;
            storageMap.delete(key);
          },
        };

        const scormInit = loadInitialStoreForMode(true, spyStorage);
        assert(
          Object.keys(scormInit.store.scenarios).length === 0,
          'SCORM initial store must ignore pre-populated localStorage'
        );
        const scormSave = saveStoreForMode(otherUserStore, true, spyStorage);
        assert(scormSave.ok === true, 'SCORM mode saveStoreForMode must succeed as no-op');
        assert(
          getCount === 0 && setCount === 0 && removeCount === 0,
          `SCORM mode must make 0 localStorage calls, observed get=${getCount}, set=${setCount}, remove=${removeCount}`
        );

        const hydratedFresh = hydrateScormStore(null);
        assert(
          Object.keys(hydratedFresh.scenarios).length === 0,
          'hydrateScormStore(null) must start cleanly empty'
        );

        // Standalone mode should still read and write normally
        const standaloneInit = loadInitialStoreForMode(false, spyStorage);
        assert(
          standaloneInit.store.scenarios['case-01']?.bestScore === 100,
          'Standalone mode must load persisted localStorage'
        );
        const standaloneSave = saveStoreForMode(standaloneInit.store, false, spyStorage);
        assert(standaloneSave.ok && getCount > 0 && setCount > 0, 'Standalone mode must read/write storage');
      },
    },
    {
      id: 'REG-03',
      label: 'SCORM 1.2 string "false" returns are never treated as truthy',
      fn: () => {
        const failApi: Scorm12Api = {
          LMSInitialize: () => 'false',
          LMSFinish: () => 'false',
          LMSGetValue: () => '',
          LMSSetValue: () => 'false',
          LMSCommit: () => 'false',
        };
        const failedSession = createScormSession({ API: failApi } as WindowLike);
        assert(failedSession.isAvailable === true, 'API presence detected');
        assert(failedSession.initialize() === false, 'LMSInitialize("false") must return false');

        // Separate API where initialize succeeds, but LMSCommit and LMSFinish return "false"
        const partialFailApi: Scorm12Api = {
          LMSInitialize: () => 'true',
          LMSFinish: () => 'false',
          LMSGetValue: () => '',
          LMSSetValue: () => 'true',
          LMSCommit: () => 'false',
        };
        const partialSession = createScormSession({ API: partialFailApi } as WindowLike);
        assert(partialSession.initialize() === true, 'LMSInitialize("true") must succeed');

        const store = createEmptyPersistedStore();
        const result = evaluateAttempt(case01, {});
        const report = partialSession.reportSubmission({
          store,
          canonicalCategories: manifest.canonicalFlawCategories,
          scenarioId: 'case-01',
          currentResult: result,
        });
        assert(report.committed === false, 'LMSCommit("false") must report committed=false');
        assert(partialSession.finish() === false, 'LMSFinish("false") must return false');
      },
    },
    {
      id: 'REG-04',
      label: 'LMSCommit("") fires on submit and LMSFinish("") fires strictly once idempotently',
      fn: () => {
        let commitCalls = 0;
        let finishCalls = 0;
        const api: Scorm12Api = {
          LMSInitialize: () => 'true',
          LMSFinish: () => {
            finishCalls += 1;
            return 'true';
          },
          LMSGetValue: () => '',
          LMSSetValue: () => 'true',
          LMSCommit: () => {
            commitCalls += 1;
            return 'true';
          },
        };

        const session = createScormSession({ API: api } as WindowLike);
        assert(session.initialize() === true, 'Initialize should succeed');

        const flags: LearnerFlagsMap = {
          'c1-04': { clauseId: 'c1-04', category: 'Superannuation Caps & Legislation', note: '' },
        };
        const result = evaluateAttempt(case01, flags);
        const store = createEmptyPersistedStore();
        store.scenarios['case-01'] = recordSubmittedAttempt(undefined, result, flags);

        const report = session.reportSubmission({
          store,
          canonicalCategories: manifest.canonicalFlawCategories,
          scenarioId: 'case-01',
          currentResult: result,
        });
        assert(report.committed === true && commitCalls === 1, `Expected 1 LMSCommit call, got ${commitCalls}`);

        // Simulate both pagehide and beforeunload firing
        const firstFinish = session.finish();
        const secondFinish = session.finish();
        assert(firstFinish === true, 'First LMSFinish should return true');
        assert(secondFinish === false, 'Second LMSFinish must be idempotent no-op returning false');
        assert(finishCalls === 1, `Expected LMSFinish to be called once, got ${finishCalls}`);
      },
    },
    {
      id: 'REG-05',
      label: 'Best-score-wins and prior passed status never downgrade on lower retry (PM-04)',
      fn: () => {
        const cmi: Record<string, string> = {};
        const api: Scorm12Api = {
          LMSInitialize: () => 'true',
          LMSFinish: () => 'true',
          LMSGetValue: (k) => cmi[k] ?? '',
          LMSSetValue: (k, v) => {
            cmi[k] = v;
            return 'true';
          },
          LMSCommit: () => 'true',
        };
        const session = createScormSession({ API: api } as WindowLike);
        session.initialize();

        const passFlags: LearnerFlagsMap = {
          'c1-04': { clauseId: 'c1-04', category: 'Superannuation Caps & Legislation', note: '' },
          'c1-06': { clauseId: 'c1-06', category: 'Replacement of Product & Insurance Loss (s947D)', note: '' },
          'c1-09': { clauseId: 'c1-09', category: 'Risk Profile & Asset Allocation', note: '' },
          'c1-10': { clauseId: 'c1-10', category: 'Cashflow, Liquidity & Modelling', note: '' },
          'c1-13': { clauseId: 'c1-13', category: 'Fee Reconciliation & Disclosure', note: '' },
        };
        const passResult = evaluateAttempt(case01, passFlags);
        const store = createEmptyPersistedStore();
        store.scenarios['case-01'] = recordSubmittedAttempt(undefined, passResult, passFlags);

        session.reportSubmission({
          store,
          canonicalCategories: manifest.canonicalFlawCategories,
          scenarioId: 'case-01',
          currentResult: passResult,
        });
        assert(cmi['cmi.core.score.raw'] === '100' && cmi['cmi.core.lesson_status'] === 'passed', 'First pass should report 100 passed');

        // Lower failing retry (0%)
        const failResult = evaluateAttempt(case01, {});
        store.scenarios['case-01'] = recordSubmittedAttempt(store.scenarios['case-01'], failResult, {});
        session.reportSubmission({
          store,
          canonicalCategories: manifest.canonicalFlawCategories,
          scenarioId: 'case-01',
          currentResult: failResult,
        });

        assert(
          cmi['cmi.core.score.raw'] === '100' && cmi['cmi.core.lesson_status'] === 'passed',
          `Expected 100/passed preserved, got ${cmi['cmi.core.score.raw']}/${cmi['cmi.core.lesson_status']}`
        );

        // Verify localStorage adapter still saves cleanly when requested directly
        const mem = new Map<string, string>();
        const res = savePersistedStore(store, {
          getItem: (k) => mem.get(k) ?? null,
          setItem: (k, v) => mem.set(k, v),
          removeItem: (k) => mem.delete(k),
        });
        assert(res.ok === true, 'Direct savePersistedStore should succeed');
      },
    },
    {
      id: 'REG-06',
      label: 'Progressive Answer Reveal gates unfound answers, CRM flags & Copy QA Summary; ?feedback=open overrides',
      fn: () => {
        assert(parseFeedbackModeFromSearch('?scenario=case-01') === 'scaffolded', 'Default feedback mode must be scaffolded');
        assert(parseFeedbackModeFromSearch('?scenario=case-01&feedback=open') === 'open', '?feedback=open must parse as open');
        assert(parseFeedbackModeFromSearch('?feedback=OPEN') === 'open', '?feedback=OPEN must be case-insensitive');

        // 1 wrong-category hit + 1 exact hit + 3 missed flaws (failed attempt: 30%)
        const partialFlags: LearnerFlagsMap = {
          'c1-04': { clauseId: 'c1-04', category: 'Superannuation Caps & Legislation', note: 'Cap breach' },
          'c1-06': { clauseId: 'c1-06', category: 'Fee Reconciliation & Disclosure', note: 'Wrong cat' },
        };
        const result = evaluateAttempt(case01, partialFlags);
        assert(result.passed === false, 'Partial attempt must fail');

        // Attempt 1 (Failed): fullRevealUnlocked=false, no section hints, no Study Mode button
        const recAttempt1 = recordSubmittedAttempt(undefined, result, partialFlags);
        const vis1 = resolveFeedbackVisibility({
          feedbackMode: 'scaffolded',
          scoringResult: result,
          scenarioRecord: recAttempt1,
          studyModeRevealed: false,
        });
        assert(vis1.fullRevealUnlocked === false, 'Attempt 1 fail must not unlock full reveal');
        assert(vis1.showSectionHints === false, 'Attempt 1 fail must not show section hints');
        assert(vis1.canUnlockStudyMode === false, 'Attempt 1 fail must not offer Study Mode');

        // Clause-level reveal checks on failed Attempt 1
        const evExact = result.evaluations.find((e) => e.clause.id === 'c1-04')!;
        const evWrongCat = result.evaluations.find((e) => e.clause.id === 'c1-06')!;
        const evMissed = result.evaluations.find((e) => e.clause.id === 'c1-09')!;
        const evClean = result.evaluations.find((e) => e.clause.id === 'c1-01')!;
        assert(getClauseRevealLevel(evExact, false) === 'full', 'Exact match reveals full feedback');
        assert(getClauseRevealLevel(evWrongCat, false) === 'category_hint_only', 'Wrong category hides exact answer');
        assert(getClauseRevealLevel(evMissed, false) === 'neutral_hidden', 'Missed flaw must be indistinguishable from clean');
        assert(getClauseRevealLevel(evClean, false) === 'neutral_hidden', 'Clean clause must be neutral_hidden');

        // Spoiler-safe Copy QA Summary must NOT leak missed clause IDs or wrong-category correct answer
        const gatedSummary = formatQaReviewSummary(case01, result, { fullRevealUnlocked: false });
        assert(!gatedSummary.includes('[c1-09]'), 'Gated summary must not leak missed clause c1-09');
        assert(!gatedSummary.includes('Replacement of Product & Insurance Loss (s947D)'), 'Gated summary must not leak correct category for wrong-category flag');
        assert(gatedSummary.includes('Unflagged Compliance Issues Remaining: 3'), 'Gated summary should note remaining count');

        // Attempt 2 (Failed): unlocks section hints, still hides Study Mode
        const recAttempt2 = recordSubmittedAttempt(recAttempt1, result, partialFlags);
        const vis2 = resolveFeedbackVisibility({
          feedbackMode: 'scaffolded',
          scoringResult: result,
          scenarioRecord: recAttempt2,
          studyModeRevealed: false,
        });
        assert(vis2.fullRevealUnlocked === false, 'Attempt 2 fail must not unlock full reveal');
        assert(vis2.showSectionHints === true && vis2.missedSections.length === 3, 'Attempt 2 fail must unlock 3 section hints');
        assert(vis2.canUnlockStudyMode === false, 'Attempt 2 fail must not offer Study Mode');

        // Attempt 3 (Failed): offers Study Mode; toggling reveals full answers
        const recAttempt3 = recordSubmittedAttempt(recAttempt2, result, partialFlags);
        const vis3Locked = resolveFeedbackVisibility({
          feedbackMode: 'scaffolded',
          scoringResult: result,
          scenarioRecord: recAttempt3,
          studyModeRevealed: false,
        });
        assert(vis3Locked.canUnlockStudyMode === true && vis3Locked.fullRevealUnlocked === false, 'Attempt 3 must offer Study Mode unlock');
        const vis3Unlocked = resolveFeedbackVisibility({
          feedbackMode: 'scaffolded',
          scoringResult: result,
          scenarioRecord: recAttempt3,
          studyModeRevealed: true,
        });
        assert(vis3Unlocked.fullRevealUnlocked === true, 'Study Mode click on Attempt 3+ must unlock full reveal');

        // ?feedback=open unlocks immediately on Attempt 1 fail
        const visOpen = resolveFeedbackVisibility({
          feedbackMode: 'open',
          scoringResult: result,
          scenarioRecord: recAttempt1,
          studyModeRevealed: false,
        });
        assert(visOpen.fullRevealUnlocked === true, '?feedback=open must unlock full reveal immediately');
      },
    },
    {
      id: 'REG-07',
      label: 'SCORM 1.2 Draft Auto-Save persists flags + bounded 60-char notes with exit=suspend and <1,500 chars',
      fn: () => {
        const cmi: Record<string, string> = { 'cmi.core.lesson_status': 'not attempted' };
        let commitCalls = 0;
        const api: Scorm12Api = {
          LMSInitialize: () => 'true',
          LMSFinish: () => 'true',
          LMSGetValue: (k) => cmi[k] ?? '',
          LMSSetValue: (k, v) => {
            cmi[k] = v;
            return 'true';
          },
          LMSCommit: () => {
            commitCalls += 1;
            return 'true';
          },
        };

        const session1 = createScormSession({ API: api } as WindowLike);
        session1.initialize();

        const longNote = 'A'.repeat(120);
        const draftStore = createEmptyPersistedStore();
        draftStore.scenarios['case-01'] = {
          ...createDefaultScenarioRecord('case-01'),
          inProgressFlags: {
            'c1-04': {
              clauseId: 'c1-04',
              category: 'Superannuation Caps & Legislation',
              note: longNote,
            },
            'c1-09': {
              clauseId: 'c1-09',
              category: 'Risk Profile & Asset Allocation',
              note: '',
            },
          },
        };

        const draftReport = session1.saveDraft({
          store: draftStore,
          canonicalCategories: manifest.canonicalFlawCategories,
          scenarioId: 'case-01',
        });

        assert(draftReport.committed === true && commitCalls === 1, 'saveDraft must commit synchronously');
        assert(draftReport.suspendDataLength <= MAX_SCORM_SUSPEND_DATA_CHARS, 'Draft suspend_data must stay under 1,500 chars');
        assert(cmi['cmi.core.exit'] === 'suspend', 'saveDraft must set cmi.core.exit=suspend');
        assert(cmi['cmi.core.lesson_status'] === 'incomplete', 'First draft must set lesson_status=incomplete');

        // Reopen window in a fresh SCORM session and verify inProgressFlags + bounded note hydrate cleanly
        const session2 = createScormSession({ API: api } as WindowLike);
        const hydrated = session2.readSuspendData(manifest.canonicalFlawCategories);
        assert(hydrated !== null, 'Reopened SCORM session must hydrate draft suspend_data');
        const rec = hydrated!.scenarios['case-01'];
        assert(rec && rec.bestScore === null && rec.attemptCount === 0, 'Draft-only record must keep bestScore=null and attemptCount=0');
        assert(
          rec.inProgressFlags['c1-04']?.category === 'Superannuation Caps & Legislation',
          'Draft flag c1-04 must restore into inProgressFlags'
        );
        assert(
          rec.inProgressFlags['c1-04']?.note.length === MAX_SCORM_NOTE_CHARS,
          `Draft note must be bounded to ${MAX_SCORM_NOTE_CHARS} chars`
        );
        assert(
          rec.inProgressFlags['c1-09']?.note === '',
          'Empty draft note must restore as empty string'
        );

        // Verify saving a new draft AFTER already passing never downgrades lesson_status from 'passed'
        cmi['cmi.core.lesson_status'] = 'passed';
        draftStore.scenarios['case-01'].everPassed = true;
        draftStore.scenarios['case-01'].bestScore = 100;
        draftStore.scenarios['case-01'].attemptCount = 1;
        session2.saveDraft({
          store: draftStore,
          canonicalCategories: manifest.canonicalFlawCategories,
          scenarioId: 'case-01',
        });
        assert(
          cmi['cmi.core.lesson_status'] === 'passed',
          'saveDraft must never downgrade a prior passed lesson_status to incomplete'
        );
      },
    },
    {
      id: 'REG-08',
      label: 'SCORM 1.2 scores < 80 write lesson_status="incomplete" (never "failed") to prevent Moodle 4.5 Review Mode lock',
      fn: () => {
        const cmi: Record<string, string> = {};
        const api: Scorm12Api = {
          LMSInitialize: () => 'true',
          LMSFinish: () => 'true',
          LMSGetValue: (k) => cmi[k] ?? '',
          LMSSetValue: (k, v) => {
            cmi[k] = v;
            return 'true';
          },
          LMSCommit: () => 'true',
        };
        const session = createScormSession({ API: api } as WindowLike);
        session.initialize();

        const partialFlags: LearnerFlagsMap = {
          'c1-04': { clauseId: 'c1-04', category: 'Superannuation Caps & Legislation', note: '' },
          'c1-06': { clauseId: 'c1-06', category: 'Replacement of Product & Insurance Loss (s947D)', note: '' },
          'c1-09': { clauseId: 'c1-09', category: 'Risk Profile & Asset Allocation', note: '' },
        };
        const partialResult = evaluateAttempt(case01, partialFlags);
        assert(partialResult.scorePct === 60 && partialResult.passed === false, 'Expected 60% non-passing attempt');

        const store = createEmptyPersistedStore();
        store.scenarios['case-01'] = recordSubmittedAttempt(undefined, partialResult, partialFlags);

        const report = session.reportSubmission({
          store,
          canonicalCategories: manifest.canonicalFlawCategories,
          scenarioId: 'case-01',
          currentResult: partialResult,
        });

        assert(
          report.reportedStatus === 'incomplete' && cmi['cmi.core.lesson_status'] === 'incomplete',
          `Expected lesson_status="incomplete" for 60% score, got "${cmi['cmi.core.lesson_status']}"`
        );
        assert(
          cmi['cmi.core.score.raw'] === '60',
          `Expected score.raw="60", got "${cmi['cmi.core.score.raw']}"`
        );
      },
    },
  ];

  const results: RegressionResult[] = tests.map((t) => {
    try {
      t.fn();
      return { id: t.id, label: t.label, passed: true };
    } catch (err) {
      return {
        id: t.id,
        label: t.label,
        passed: false,
        detail: err instanceof Error ? err.message : String(err),
      };
    }
  });

  for (const r of results) {
    const icon = r.passed ? 'PASS' : 'FAIL';
    console.log(`[${icon}] ${r.id} — ${r.label}${r.detail ? ` :: ${r.detail}` : ''}`);
  }

  const failed = results.filter((r) => !r.passed).length;
  const total = results.length;
  const status = failed === 0 ? 'PASS' : 'FAIL';
  console.log(`\nSTATUS: ${status} | Failed: ${failed} | Total: ${total}`);

  if (failed > 0) {
    process.exit(1);
  }
}

runPhase3Regressions();
