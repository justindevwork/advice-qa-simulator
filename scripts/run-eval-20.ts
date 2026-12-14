import fs from 'node:fs';
import path from 'node:path';
import {
  createScormSession,
  type Scorm12Api,
  type WindowLike,
} from '../src/adapters/scormAdapter.ts';
import {
  loadPersistedStore,
  savePersistedStore,
  type StorageLike,
} from '../src/adapters/storageAdapter.ts';
import {
  getHubScenarios,
  isScormSingleActivityLocked,
  parseScenarioIdFromSearch,
  resolveScenarioRoute,
} from '../src/core/routing.ts';
import {
  evaluateAttempt,
  recordSubmittedAttempt,
  resetScenarioForRetry,
} from '../src/core/scoring.ts';
import type { LearnerFlagsMap, ScenarioCartridge, ScenarioManifest } from '../src/core/types.ts';
import { validateManifest, validateScenarioCartridge } from '../src/core/validation.ts';

interface EvalCaseResult {
  id: string;
  label: string;
  passed: boolean;
  detail?: string;
}

const scenariosDir = path.resolve(process.cwd(), 'public/scenarios');

function loadJsonFile(filename: string): unknown {
  const fullPath = path.join(scenariosDir, filename);
  return JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
}

function assert(condition: unknown, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => (map.has(key) ? map.get(key)! : null),
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

function runAll20Evals(): void {
  const manifest: ScenarioManifest = validateManifest(loadJsonFile('manifest.json'));
  const case01Entry = manifest.scenarios.find((s) => s.id === 'case-01');
  const case02Entry = manifest.scenarios.find((s) => s.id === 'case-02');
  assert(case01Entry && case02Entry, 'Manifest must define case-01 and case-02.');

  const case01: ScenarioCartridge = validateScenarioCartridge(
    loadJsonFile('case-01.json'),
    case01Entry
  );
  const case02: ScenarioCartridge = validateScenarioCartridge(
    loadJsonFile('case-02.json'),
    case02Entry
  );

  const cases: Array<{ id: string; label: string; fn: () => void }> = [
    // Group 1: True Positives (10 Cases — All Planted Flaws)
    {
      id: 'EV-01',
      label: 'case-01 c1-04 exact match (+20 pts & feedback)',
      fn: () => {
        const res = evaluateAttempt(case01, {
          'c1-04': {
            clauseId: 'c1-04',
            category: 'Superannuation Caps & Legislation',
            note: '',
          },
        });
        const ev = res.evaluations.find((e) => e.clause.id === 'c1-04')!;
        assert(ev.pointsDelta === 20 && ev.outcome === 'exact_match', `Expected +20, got ${ev.pointsDelta}`);
        const fb = ev.clause.feedback;
        assert(
          fb.includes('$18,000') && fb.includes('$20,000') && fb.includes('$38,000') && fb.includes('$32,500') && fb.includes('$512,000'),
          'Feedback missing expected CC cap & TSB figures'
        );
      },
    },
    {
      id: 'EV-02',
      label: 'case-01 c1-06 exact match (+20 pts & feedback)',
      fn: () => {
        const res = evaluateAttempt(case01, {
          'c1-06': {
            clauseId: 'c1-06',
            category: 'Replacement of Product & Insurance Loss (s947D)',
            note: '',
          },
        });
        const ev = res.evaluations.find((e) => e.clause.id === 'c1-06')!;
        assert(ev.pointsDelta === 20 && ev.outcome === 'exact_match', `Expected +20, got ${ev.pointsDelta}`);
        const fb = ev.clause.feedback;
        assert(
          fb.includes('$450,000') && fb.includes('hypertension') && fb.includes('2024'),
          'Feedback missing expected insurance cancellation & underwriting risk details'
        );
      },
    },
    {
      id: 'EV-03',
      label: 'case-01 c1-09 exact match (+20 pts & feedback)',
      fn: () => {
        const res = evaluateAttempt(case01, {
          'c1-09': {
            clauseId: 'c1-09',
            category: 'Risk Profile & Asset Allocation',
            note: '',
          },
        });
        const ev = res.evaluations.find((e) => e.clause.id === 'c1-09')!;
        assert(ev.pointsDelta === 20 && ev.outcome === 'exact_match', `Expected +20, got ${ev.pointsDelta}`);
        const fb = ev.clause.feedback;
        assert(
          fb.includes('90/10') && fb.includes('60/40') && fb.includes('s961B') && fb.includes('s961G'),
          'Feedback missing expected risk profile mismatch & s961B/s961G references'
        );
      },
    },
    {
      id: 'EV-04',
      label: 'case-01 c1-10 exact match (+20 pts & feedback)',
      fn: () => {
        const res = evaluateAttempt(case01, {
          'c1-10': {
            clauseId: 'c1-10',
            category: 'Cashflow, Liquidity & Modelling',
            note: '',
          },
        });
        const ev = res.evaluations.find((e) => e.clause.id === 'c1-10')!;
        assert(ev.pointsDelta === 20 && ev.outcome === 'exact_match', `Expected +20, got ${ev.pointsDelta}`);
        const fb = ev.clause.feedback;
        assert(
          fb.includes('$20,000') && fb.includes('December 2027') && fb.includes('waterproofing') && fb.includes('$30,000'),
          'Feedback missing expected Dec 2027 waterproofing & $30k buffer breach details'
        );
      },
    },
    {
      id: 'EV-05',
      label: 'case-01 c1-13 exact match (+20 pts & feedback)',
      fn: () => {
        const res = evaluateAttempt(case01, {
          'c1-13': {
            clauseId: 'c1-13',
            category: 'Fee Reconciliation & Disclosure',
            note: '',
          },
        });
        const ev = res.evaluations.find((e) => e.clause.id === 'c1-13')!;
        assert(ev.pointsDelta === 20 && ev.outcome === 'exact_match', `Expected +20, got ${ev.pointsDelta}`);
        const fb = ev.clause.feedback;
        assert(
          fb.includes('$2,150') && fb.includes('$2,947') && fb.includes('$2,750') && fb.includes('$3,300'),
          'Feedback missing expected wrap & advice fee contradiction figures'
        );
      },
    },
    {
      id: 'EV-06',
      label: 'case-02 c2-05 exact match (+20 pts & feedback)',
      fn: () => {
        const res = evaluateAttempt(case02, {
          'c2-05': {
            clauseId: 'c2-05',
            category: 'Superannuation Caps & Legislation',
            note: '',
          },
        });
        const ev = res.evaluations.find((e) => e.clause.id === 'c2-05')!;
        assert(ev.pointsDelta === 20 && ev.outcome === 'exact_match', `Expected +20, got ${ev.pointsDelta}`);
        const fb = ev.clause.feedback;
        assert(
          fb.includes('$360,000') && fb.includes('FY2024–25') && fb.includes('$200,000') && fb.includes('$30,000'),
          'Feedback missing locked $360k bring-forward cap & $30k excess details'
        );
      },
    },
    {
      id: 'EV-07',
      label: 'case-02 c2-08 exact match (+20 pts & feedback)',
      fn: () => {
        const res = evaluateAttempt(case02, {
          'c2-08': {
            clauseId: 'c2-08',
            category: 'Replacement of Product & Insurance Loss (s947D)',
            note: '',
          },
        });
        const ev = res.evaluations.find((e) => e.clause.id === 'c2-08')!;
        assert(ev.pointsDelta === 20 && ev.outcome === 'exact_match', `Expected +20, got ${ev.pointsDelta}`);
        const fb = ev.clause.feedback;
        assert(
          fb.includes('$185') && fb.includes('$2,330') && fb.includes('12.6-year') && fb.includes('$0 switch cost'),
          'Feedback missing platform payback & $0 internal ABP details'
        );
      },
    },
    {
      id: 'EV-08',
      label: 'case-02 c2-10 exact match (+20 pts & feedback)',
      fn: () => {
        const res = evaluateAttempt(case02, {
          'c2-10': {
            clauseId: 'c2-10',
            category: 'Taxation & Capital Gains (CGT)',
            note: '',
          },
        });
        const ev = res.evaluations.find((e) => e.clause.id === 'c2-10')!;
        assert(ev.pointsDelta === 20 && ev.outcome === 'exact_match', `Expected +20, got ${ev.pointsDelta}`);
        const fb = ev.clause.feedback;
        assert(
          fb.includes('$120,000') && fb.includes('$60,000') && fb.includes('$19,200') && fb.includes('32%'),
          'Feedback missing unmodelled CGT gain & $19,200 tax details'
        );
      },
    },
    {
      id: 'EV-09',
      label: 'case-02 c2-12 exact match (+20 pts & feedback)',
      fn: () => {
        const res = evaluateAttempt(case02, {
          'c2-12': {
            clauseId: 'c2-12',
            category: 'Centrelink & Social Security',
            note: '',
          },
        });
        const ev = res.evaluations.find((e) => e.clause.id === 'c2-12')!;
        assert(ev.pointsDelta === 20 && ev.outcome === 'exact_match', `Expected +20, got ${ev.pointsDelta}`);
        const fb = ev.clause.feedback;
        assert(
          fb.includes('$310,000') && fb.includes('$1,295,000') && fb.includes('$1,121,000') && fb.includes('$5,304'),
          'Feedback missing Sam TTR exemption loss & $5,304 Age Pension impact'
        );
      },
    },
    {
      id: 'EV-10',
      label: 'case-02 c2-14 exact match (+20 pts & feedback)',
      fn: () => {
        const res = evaluateAttempt(case02, {
          'c2-14': {
            clauseId: 'c2-14',
            category: 'Cashflow, Liquidity & Modelling',
            note: '',
          },
        });
        const ev = res.evaluations.find((e) => e.clause.id === 'c2-14')!;
        assert(ev.pointsDelta === 20 && ev.outcome === 'exact_match', `Expected +20, got ${ev.pointsDelta}`);
        const fb = ev.clause.feedback;
        assert(
          fb.includes('0.00% CPI') && fb.includes('$418,000') && fb.includes('Future Value') && fb.includes('Present Value'),
          'Feedback missing 0% CPI & nominal FV mislabelling details'
        );
      },
    },

    // Group 2: Decoy False-Positive Checks (6 Cases — Anti-Gaming Verification)
    {
      id: 'EV-11',
      label: 'case-01 c1-03 clean decoy (-10 pts penalty)',
      fn: () => {
        const res = evaluateAttempt(case01, {
          'c1-03': {
            clauseId: 'c1-03',
            category: 'Superannuation Caps & Legislation',
            note: '',
          },
        });
        const ev = res.evaluations.find((e) => e.clause.id === 'c1-03')!;
        assert(ev.pointsDelta === -10 && ev.outcome === 'false_positive', `Expected -10, got ${ev.pointsDelta}`);
        assert(
          ev.clause.feedback.includes('$11,400') && ev.clause.feedback.includes('$17,400'),
          'Feedback missing compliant Priya sal sac verification'
        );
      },
    },
    {
      id: 'EV-12',
      label: 'case-01 c1-11 clean decoy (-10 pts penalty)',
      fn: () => {
        const res = evaluateAttempt(case01, {
          'c1-11': {
            clauseId: 'c1-11',
            category: 'Cashflow, Liquidity & Modelling',
            note: '',
          },
        });
        const ev = res.evaluations.find((e) => e.clause.id === 'c1-11')!;
        assert(ev.pointsDelta === -10 && ev.outcome === 'false_positive', `Expected -10, got ${ev.pointsDelta}`);
        assert(
          ev.clause.feedback.includes('8.97%') && ev.clause.feedback.includes('10.00%'),
          'Feedback missing exact offset pre-tax return confirmation'
        );
      },
    },
    {
      id: 'EV-13',
      label: 'case-01 click-everything gaming test (all 15 clauses = 0% FAIL)',
      fn: () => {
        const allFlags: LearnerFlagsMap = {};
        for (const clause of case01.draftClauses) {
          allFlags[clause.id] = {
            clauseId: clause.id,
            category: clause.isFlaw
              ? clause.flawCategory
              : case01.scoringRules.flawCategories[0],
            note: '',
          };
        }
        const res = evaluateAttempt(case01, allFlags);
        assert(res.exactMatches === 5, `Expected 5 exact TP, got ${res.exactMatches}`);
        assert(res.falsePositives === 10, `Expected 10 FP, got ${res.falsePositives}`);
        assert(res.rawPoints === 0 && res.score === 0 && res.scorePct === 0, `Expected 0%, got ${res.scorePct}%`);
        assert(res.passed === false, 'Click-everything brute force must FAIL');
      },
    },
    {
      id: 'EV-14',
      label: 'case-02 c2-07 clean decoy (-10 pts penalty)',
      fn: () => {
        const res = evaluateAttempt(case02, {
          'c2-07': {
            clauseId: 'c2-07',
            category: 'Superannuation Caps & Legislation',
            note: '',
          },
        });
        const ev = res.evaluations.find((e) => e.clause.id === 'c2-07')!;
        assert(ev.pointsDelta === -10 && ev.outcome === 'false_positive', `Expected -10, got ${ev.pointsDelta}`);
        assert(
          ev.clause.feedback.includes('5%') && ev.clause.feedback.includes('65–74'),
          'Feedback missing 5% statutory ABP minimum drawdown confirmation'
        );
      },
    },
    {
      id: 'EV-15',
      label: 'case-02 c2-13 clean decoy (-10 pts penalty)',
      fn: () => {
        const res = evaluateAttempt(case02, {
          'c2-13': {
            clauseId: 'c2-13',
            category: 'Centrelink & Social Security',
            note: '',
          },
        });
        const ev = res.evaluations.find((e) => e.clause.id === 'c2-13')!;
        assert(ev.pointsDelta === -10 && ev.outcome === 'false_positive', `Expected -10, got ${ev.pointsDelta}`);
        const fb = ev.clause.feedback;
        assert(
          fb.includes('$499,000') && fb.includes('$1,121,000') && fb.includes('1.75%') && fb.includes('3.75%') && fb.includes('$110,600'),
          'Feedback missing exact 20 Sept 2026 Centrelink rates confirmation'
        );
      },
    },
    {
      id: 'EV-16',
      label: 'case-02 score floors cleanly at 0 (never negative)',
      fn: () => {
        const res = evaluateAttempt(case02, {
          'c2-01': { clauseId: 'c2-01', category: 'Fee Reconciliation & Disclosure', note: '' },
          'c2-02': { clauseId: 'c2-02', category: 'Cashflow, Liquidity & Modelling', note: '' },
        });
        assert(res.rawPoints === -20, `Expected raw -20, got ${res.rawPoints}`);
        assert(res.score === 0 && res.scorePct === 0, `Expected floor 0, got ${res.score}`);
        assert(res.passed === false, 'Expected failed status');
      },
    },

    // Group 3: Manifest, URL-Param, SCORM 1.2 & Standalone Boundaries (4 Cases)
    {
      id: 'EV-17',
      label: 'Manifest lifecycle visibility & archived direct launch',
      fn: () => {
        const hub = getHubScenarios(manifest);
        const activeIds = hub.active.map((s) => s.id);
        const comingSoonIds = hub.comingSoon.map((s) => s.id);
        const visibleIds = hub.visible.map((s) => s.id);

        assert(
          activeIds.includes('case-01') && activeIds.includes('case-02') && activeIds.length === 2,
          `Expected active [case-01, case-02], got ${activeIds.join(', ')}`
        );
        assert(
          comingSoonIds.includes('case-03-ai-qa') && comingSoonIds.length === 1,
          `Expected coming_soon [case-03-ai-qa], got ${comingSoonIds.join(', ')}`
        );
        assert(
          !visibleIds.includes('case-00-fy2526-legacy'),
          'Archived case-00-fy2526-legacy must be hidden from Hub'
        );

        const archivedRoute = resolveScenarioRoute(
          manifest,
          parseScenarioIdFromSearch('?scenario=case-00-fy2526-legacy')
        );
        assert(
          archivedRoute.kind === 'archived' && archivedRoute.entry.id === 'case-00-fy2526-legacy',
          `Expected archived route, got ${archivedRoute.kind}`
        );
      },
    },
    {
      id: 'EV-18',
      label: 'URL-param direct launch & invalid param fallback',
      fn: () => {
        const directRoute = resolveScenarioRoute(
          manifest,
          parseScenarioIdFromSearch('?scenario=case-02')
        );
        assert(
          directRoute.kind === 'active' && directRoute.entry.id === 'case-02',
          `Expected active case-02 route, got ${directRoute.kind}`
        );

        const invalidRoute = resolveScenarioRoute(
          manifest,
          parseScenarioIdFromSearch('?scenario=does-not-exist')
        );
        assert(
          invalidRoute.kind === 'invalid' && invalidRoute.requestedId === 'does-not-exist',
          `Expected invalid route for does-not-exist, got ${invalidRoute.kind}`
        );
      },
    },
    {
      id: 'EV-19',
      label: 'SCORM 1.2 LMS mode (4/5 exact = 80% passed, suspend_data < 1,500 chars, best-score retry)',
      fn: () => {
        const calls: string[] = [];
        const cmi: Record<string, string> = {};
        const mockApi: Scorm12Api = {
          LMSInitialize: () => {
            calls.push('LMSInitialize');
            return 'true';
          },
          LMSFinish: () => {
            calls.push('LMSFinish');
            return 'true';
          },
          LMSGetValue: (el) => cmi[el] ?? '',
          LMSSetValue: (el, val) => {
            cmi[el] = val;
            calls.push(`LMSSetValue:${el}`);
            return 'true';
          },
          LMSCommit: () => {
            calls.push('LMSCommit');
            return 'true';
          },
        };

        const fakeWindow: WindowLike = { API: mockApi };
        const session = createScormSession(fakeWindow);
        assert(session.isAvailable === true, 'Expected SCORM API to be discovered');
        assert(session.initialize() === true, 'Expected LMSInitialize to succeed');

        const flags4of5: LearnerFlagsMap = {
          'c1-04': { clauseId: 'c1-04', category: 'Superannuation Caps & Legislation', note: 'Cap breach' },
          'c1-06': { clauseId: 'c1-06', category: 'Replacement of Product & Insurance Loss (s947D)', note: 'Insurance' },
          'c1-09': { clauseId: 'c1-09', category: 'Risk Profile & Asset Allocation', note: 'RPQ' },
          'c1-10': { clauseId: 'c1-10', category: 'Cashflow, Liquidity & Modelling', note: 'Reno' },
        };

        const result = evaluateAttempt(case01, flags4of5);
        assert(result.scorePct === 80 && result.passed === true && result.detectedFlaws === 4, 'Expected 80% pass');

        const store = loadPersistedStore(createMemoryStorage()).store;
        store.scenarios['case-01'] = recordSubmittedAttempt(
          store.scenarios['case-01'],
          result,
          flags4of5
        );

        const report = session.reportSubmission({
          store,
          canonicalCategories: manifest.canonicalFlawCategories,
          scenarioId: 'case-01',
          currentResult: result,
        });

        assert(calls.includes('LMSInitialize'), 'LMSInitialize must be called');
        assert(cmi['cmi.core.score.raw'] === '80', `Expected raw score "80", got "${cmi['cmi.core.score.raw']}"`);
        assert(cmi['cmi.core.lesson_status'] === 'passed', `Expected "passed", got "${cmi['cmi.core.lesson_status']}"`);
        assert(
          typeof cmi['cmi.suspend_data'] === 'string' &&
            cmi['cmi.suspend_data'].length > 0 &&
            cmi['cmi.suspend_data'].length < 1500,
          `Expected suspend_data < 1500 chars, got ${cmi['cmi.suspend_data']?.length}`
        );
        assert(calls.includes('LMSCommit') && report.committed, 'LMSCommit must be called');

        // Confirm best-score-wins on a subsequent lower practice retry
        const retryResult = evaluateAttempt(case01, {
          'c1-04': { clauseId: 'c1-04', category: 'Superannuation Caps & Legislation', note: '' },
        });
        assert(retryResult.scorePct === 20 && retryResult.passed === false, 'Expected 20% fail on retry');
        store.scenarios['case-01'] = recordSubmittedAttempt(
          store.scenarios['case-01'],
          retryResult,
          { 'c1-04': { clauseId: 'c1-04', category: 'Superannuation Caps & Legislation', note: '' } }
        );
        session.reportSubmission({
          store,
          canonicalCategories: manifest.canonicalFlawCategories,
          scenarioId: 'case-01',
          currentResult: retryResult,
        });
        assert(
          cmi['cmi.core.score.raw'] === '80' && cmi['cmi.core.lesson_status'] === 'passed',
          'Subsequent lower retry must preserve highest LMS score (80) and passed status'
        );

        // Verify scenario-keyed { v: 1, s: { [scenarioId]: { b, p, n, f } } } across multiple scenarios < 1500 chars
        const case02Flags: LearnerFlagsMap = {
          'c2-05': { clauseId: 'c2-05', category: 'Superannuation Caps & Legislation', note: '' },
          'c2-08': { clauseId: 'c2-08', category: 'Replacement of Product & Insurance Loss (s947D)', note: '' },
          'c2-10': { clauseId: 'c2-10', category: 'Taxation & Capital Gains (CGT)', note: '' },
          'c2-12': { clauseId: 'c2-12', category: 'Centrelink & Social Security', note: '' },
        };
        const res2 = evaluateAttempt(case02, case02Flags);
        store.scenarios['case-02'] = recordSubmittedAttempt(
          store.scenarios['case-02'],
          res2,
          case02Flags
        );
        session.reportSubmission({
          store,
          canonicalCategories: manifest.canonicalFlawCategories,
          scenarioId: 'case-02',
          currentResult: res2,
        });
        const parsedSuspend = JSON.parse(cmi['cmi.suspend_data']) as {
          v: number;
          s: Record<string, { b: number; p: number; n: number; f: unknown[] }>;
        };
        assert(
          parsedSuspend.v === 1 &&
            parsedSuspend.s['case-01']?.b === 80 &&
            parsedSuspend.s['case-01']?.p === 1 &&
            parsedSuspend.s['case-02']?.b === 80 &&
            parsedSuspend.s['case-02']?.f.length === 4 &&
            cmi['cmi.suspend_data'].length < 1500,
          'cmi.suspend_data must preserve keyed per-scenario { v: 1, s: { [id]: { b, p, n, f } } } under 1,500 chars'
        );

        // Verify single-activity SCORM Hub lock helper
        assert(
          isScormSingleActivityLocked(true, 'case-01') === true &&
            isScormSingleActivityLocked(true, null) === false &&
            isScormSingleActivityLocked(false, 'case-01') === false,
          'Single-activity Hub lock must activate strictly when SCORM API AND ?scenario= param are both present'
        );
      },
    },
    {
      id: 'EV-20',
      label: 'Standalone mode without window.API (localStorage persist + retry preserves best score)',
      fn: () => {
        const storage = createMemoryStorage();
        const session = createScormSession({});
        assert(session.isAvailable === false, 'Standalone mode must not detect window.API');
        assert(session.initialize() === false, 'Standalone initialize should be a safe no-op');

        // Submit passing attempt
        const flags5of5: LearnerFlagsMap = {
          'c1-04': { clauseId: 'c1-04', category: 'Superannuation Caps & Legislation', note: '' },
          'c1-06': { clauseId: 'c1-06', category: 'Replacement of Product & Insurance Loss (s947D)', note: '' },
          'c1-09': { clauseId: 'c1-09', category: 'Risk Profile & Asset Allocation', note: '' },
          'c1-10': { clauseId: 'c1-10', category: 'Cashflow, Liquidity & Modelling', note: '' },
          'c1-13': { clauseId: 'c1-13', category: 'Fee Reconciliation & Disclosure', note: '' },
        };
        const res = evaluateAttempt(case01, flags5of5);
        assert(res.scorePct === 100 && res.passed === true, 'Expected 100% pass');

        let { store } = loadPersistedStore(storage);
        store.scenarios['case-01'] = recordSubmittedAttempt(
          store.scenarios['case-01'],
          res,
          flags5of5
        );
        const saved = savePersistedStore(store, storage);
        assert(saved.ok === true, 'Saving to localStorage must succeed');

        // Simulate page refresh
        const reloaded = loadPersistedStore(storage);
        assert(
          reloaded.store.scenarios['case-01']?.bestScore === 100 &&
            reloaded.store.scenarios['case-01']?.everPassed === true,
          'Reloaded store must retain bestScore 100 and everPassed true'
        );

        // Retry resets active flags while keeping best score badge
        reloaded.store.scenarios['case-01'] = resetScenarioForRetry(
          reloaded.store.scenarios['case-01'],
          'case-01'
        );
        savePersistedStore(reloaded.store, storage);

        const afterRetry = loadPersistedStore(storage);
        const rec = afterRetry.store.scenarios['case-01'];
        assert(rec.isSubmittedView === false, 'Retry must exit submitted view');
        assert(Object.keys(rec.inProgressFlags).length === 0, 'Retry must clear active flags');
        assert(rec.bestScore === 100 && rec.everPassed === true, 'Retry must preserve bestScore & passed badge');
      },
    },
  ];

  const results: EvalCaseResult[] = cases.map((testCase) => {
    try {
      testCase.fn();
      return { id: testCase.id, label: testCase.label, passed: true };
    } catch (err) {
      return {
        id: testCase.id,
        label: testCase.label,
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

runAll20Evals();
