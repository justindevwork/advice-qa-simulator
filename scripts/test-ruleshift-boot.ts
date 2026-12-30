import fs from 'node:fs';
import path from 'node:path';
import { fetchManifest, fetchScenarioCartridge } from '../src/adapters/cartridgeLoader.ts';
import type { ScenarioCartridge, ScenarioManifest } from '../src/core/types.ts';
import {
  resolveRuleShiftManifest,
  resolveRuleShiftScenario,
  type RuleShiftCartridgeBundleV1,
} from '../src/utils/ruleshiftCartridgeBoot.ts';

interface TestResult {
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

const scenariosDir = path.resolve(process.cwd(), 'public/scenarios');
const staticManifest = JSON.parse(
  fs.readFileSync(path.join(scenariosDir, 'manifest.json'), 'utf-8')
) as ScenarioManifest;
const staticCase01 = JSON.parse(
  fs.readFileSync(path.join(scenariosDir, 'case-01.json'), 'utf-8')
) as ScenarioCartridge;
const staticCase02 = JSON.parse(
  fs.readFileSync(path.join(scenariosDir, 'case-02.json'), 'utf-8')
) as ScenarioCartridge;

function setMockWindowBundle(bundle: RuleShiftCartridgeBundleV1 | undefined): void {
  const g = globalThis as unknown as {
    window?: { __RULESHIFT_CARTRIDGE_BUNDLE__?: RuleShiftCartridgeBundleV1 };
  };
  if (bundle === undefined) {
    g.window = {};
  } else {
    g.window = { __RULESHIFT_CARTRIDGE_BUNDLE__: bundle };
  }
}

function createPatchedFixtures(): {
  manifest: ScenarioManifest;
  case01: ScenarioCartridge;
  case02: ScenarioCartridge;
} {
  const patchedManifest: ScenarioManifest = structuredClone(staticManifest);
  patchedManifest.lastReviewedDate = '2027-07-01';
  patchedManifest.scenarios = patchedManifest.scenarios.map((entry) =>
    entry.id === 'case-01' || entry.id === 'case-02'
      ? { ...entry, regulatoryBaseline: 'FY2027–28 (RuleShift Patched)' }
      : entry
  );

  const patchedCase01: ScenarioCartridge = structuredClone(staticCase01);
  patchedCase01.meta.regulatoryBaseline = 'FY2027–28 (RuleShift Patched Case 01)';

  const patchedCase02: ScenarioCartridge = structuredClone(staticCase02);
  patchedCase02.meta.regulatoryBaseline = 'FY2027–28 (RuleShift Patched Case 02)';

  return { manifest: patchedManifest, case01: patchedCase01, case02: patchedCase02 };
}

async function runTests(): Promise<void> {
  const patched = createPatchedFixtures();
  const case01Entry = staticManifest.scenarios.find((s) => s.id === 'case-01')!;
  const case02Entry = staticManifest.scenarios.find((s) => s.id === 'case-02')!;

  const originalFetch = globalThis.fetch;
  let fetchCalls: string[] = [];

  const installStaticFetchMock = (): void => {
    fetchCalls = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      fetchCalls.push(url);
      if (url.endsWith('manifest.json')) {
        return new Response(JSON.stringify(staticManifest), { status: 200 });
      }
      if (url.endsWith('case-01.json')) {
        return new Response(JSON.stringify(staticCase01), { status: 200 });
      }
      if (url.endsWith('case-02.json')) {
        return new Response(JSON.stringify(staticCase02), { status: 200 });
      }
      return new Response('Not Found', { status: 404 });
    }) as typeof fetch;
  };

  const tests: Array<{ id: string; label: string; fn: () => Promise<void> }> = [
    {
      id: 'RS-01',
      label: 'Unpatched (window.__RULESHIFT_CARTRIDGE_BUNDLE__ undefined) returns static FY2026–27 manifest and cases',
      fn: async () => {
        setMockWindowBundle(undefined);
        installStaticFetchMock();

        assert(
          resolveRuleShiftManifest('plancheck', staticManifest) === staticManifest,
          'resolveRuleShiftManifest must return fallback when unpatched'
        );
        assert(
          resolveRuleShiftScenario('plancheck', 'case-01.json', staticCase01) === staticCase01,
          'resolveRuleShiftScenario(case-01) must return fallback when unpatched'
        );
        assert(
          resolveRuleShiftScenario('plancheck', 'case-02.json', staticCase02) === staticCase02,
          'resolveRuleShiftScenario(case-02) must return fallback when unpatched'
        );

        const loadedManifest = await fetchManifest();
        const loadedCase01 = await fetchScenarioCartridge(case01Entry);
        const loadedCase02 = await fetchScenarioCartridge(case02Entry);

        assert(
          loadedManifest.lastReviewedDate === staticManifest.lastReviewedDate,
          'fetchManifest must return static FY2026–27 manifest when unpatched'
        );
        assert(
          loadedCase01.meta.regulatoryBaseline === staticCase01.meta.regulatoryBaseline,
          'fetchScenarioCartridge(case-01) must return static FY2026–27 case-01 when unpatched'
        );
        assert(
          loadedCase02.meta.regulatoryBaseline === staticCase02.meta.regulatoryBaseline,
          'fetchScenarioCartridge(case-02) must return static FY2026–27 case-02 when unpatched'
        );
        assert(
          fetchCalls.length === 3,
          `Expected 3 fetch() calls when unpatched, observed ${fetchCalls.length}`
        );
      },
    },
    {
      id: 'RS-02',
      label: 'Patched (appId: "plancheck") returns injected manifest and cases without calling fetch()',
      fn: async () => {
        setMockWindowBundle({
          bundleVersion: 1,
          appId: 'plancheck',
          rulesetId: 'au-fp-fy2027-28',
          effectiveFy: 'FY2027-28',
          generatedAtIso: '2027-07-01T00:00:00Z',
          ruleset: { concessionalCap: 35000 },
          manifest: patched.manifest,
          scenarios: {
            'case-01': patched.case01,
            'case-02.json': patched.case02,
          },
        });
        installStaticFetchMock();

        assert(
          resolveRuleShiftManifest('plancheck', staticManifest) === patched.manifest,
          'resolveRuleShiftManifest must return injected manifest'
        );
        assert(
          resolveRuleShiftScenario('plancheck', 'case-01.json', staticCase01) === patched.case01,
          'resolveRuleShiftScenario must match bare key "case-01" from "case-01.json"'
        );
        assert(
          resolveRuleShiftScenario('plancheck', 'case-02', staticCase02) === patched.case02,
          'resolveRuleShiftScenario must match ".json" key from bare "case-02"'
        );

        const loadedManifest = await fetchManifest();
        const loadedCase01 = await fetchScenarioCartridge(case01Entry);
        const loadedCase02 = await fetchScenarioCartridge(case02Entry);

        assert(
          loadedManifest.lastReviewedDate === '2027-07-01',
          'fetchManifest must return injected manifest'
        );
        assert(
          loadedCase01.meta.regulatoryBaseline === 'FY2027–28 (RuleShift Patched Case 01)',
          'fetchScenarioCartridge(case-01) must return injected case-01'
        );
        assert(
          loadedCase02.meta.regulatoryBaseline === 'FY2027–28 (RuleShift Patched Case 02)',
          'fetchScenarioCartridge(case-02) must return injected case-02'
        );
        assert(
          fetchCalls.length === 0,
          `Expected 0 fetch() calls when patched, observed ${fetchCalls.length}`
        );
      },
    },
    {
      id: 'RS-03',
      label: 'Wrong appId ("papertrail") falls back cleanly to static FY2026–27 data',
      fn: async () => {
        setMockWindowBundle({
          bundleVersion: 1,
          appId: 'papertrail',
          rulesetId: 'au-fp-fy2027-28',
          effectiveFy: 'FY2027-28',
          generatedAtIso: '2027-07-01T00:00:00Z',
          ruleset: {},
          manifest: patched.manifest,
          scenarios: {
            'case-01': patched.case01,
            'case-02': patched.case02,
          },
        });
        installStaticFetchMock();

        assert(
          resolveRuleShiftManifest('plancheck', staticManifest) === staticManifest,
          'Wrong appId must fall back to static manifest'
        );
        assert(
          resolveRuleShiftScenario('plancheck', 'case-01', staticCase01) === staticCase01,
          'Wrong appId must fall back to static case-01'
        );
        assert(
          resolveRuleShiftScenario('plancheck', 'case-02', staticCase02) === staticCase02,
          'Wrong appId must fall back to static case-02'
        );

        const loadedManifest = await fetchManifest();
        const loadedCase01 = await fetchScenarioCartridge(case01Entry);
        const loadedCase02 = await fetchScenarioCartridge(case02Entry);

        assert(
          loadedManifest.lastReviewedDate === staticManifest.lastReviewedDate,
          'fetchManifest must fall back to static manifest for wrong appId'
        );
        assert(
          loadedCase01.meta.regulatoryBaseline === staticCase01.meta.regulatoryBaseline,
          'fetchScenarioCartridge(case-01) must fall back to static case-01 for wrong appId'
        );
        assert(
          loadedCase02.meta.regulatoryBaseline === staticCase02.meta.regulatoryBaseline,
          'fetchScenarioCartridge(case-02) must fall back to static case-02 for wrong appId'
        );
        assert(
          fetchCalls.length === 3,
          `Expected 3 fetch() calls for wrong appId fallback, observed ${fetchCalls.length}`
        );
      },
    },
  ];

  const results: TestResult[] = [];
  try {
    for (const t of tests) {
      try {
        await t.fn();
        results.push({ id: t.id, label: t.label, passed: true });
      } catch (err) {
        results.push({
          id: t.id,
          label: t.label,
          passed: false,
          detail: err instanceof Error ? err.message : String(err),
        });
      }
    }
  } finally {
    globalThis.fetch = originalFetch;
    setMockWindowBundle(undefined);
  }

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

void runTests();
