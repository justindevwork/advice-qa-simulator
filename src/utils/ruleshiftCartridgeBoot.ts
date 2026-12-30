export type RuleShiftAppId = 'papertrail' | 'plancheck';

export interface RuleShiftCartridgeBundleV1 {
  bundleVersion: 1;
  appId: RuleShiftAppId;
  rulesetId: string;
  effectiveFy: string;
  generatedAtIso: string;
  ruleset: Record<string, unknown>;
  manifest: unknown;
  scenarios: Record<string, unknown>;
}

declare global {
  interface Window {
    __RULESHIFT_CARTRIDGE_BUNDLE__?: RuleShiftCartridgeBundleV1;
  }
}

export function getRuleShiftBundle(
  expectedAppId: RuleShiftAppId,
): RuleShiftCartridgeBundleV1 | null {
  if (typeof window === 'undefined') return null;
  const bundle = window.__RULESHIFT_CARTRIDGE_BUNDLE__;
  if (
    !bundle ||
    typeof bundle !== 'object' ||
    bundle.bundleVersion !== 1 ||
    bundle.appId !== expectedAppId ||
    !bundle.scenarios ||
    typeof bundle.scenarios !== 'object'
  ) {
    return null;
  }
  return bundle;
}

export function resolveRuleShiftManifest<T>(
  expectedAppId: RuleShiftAppId,
  fallbackManifest: T,
): T {
  const bundle = getRuleShiftBundle(expectedAppId);
  return bundle?.manifest ? (bundle.manifest as T) : fallbackManifest;
}

export function resolveRuleShiftScenario<T>(
  expectedAppId: RuleShiftAppId,
  scenarioKey: string,
  fallbackScenario: T,
): T {
  const bundle = getRuleShiftBundle(expectedAppId);
  if (!bundle) return fallbackScenario;

  const bareKey = scenarioKey.replace(/^.*\//, '').replace(/\.json$/i, '');
  const candidates = [scenarioKey, bareKey, `${bareKey}.json`];

  for (const key of candidates) {
    if (Object.prototype.hasOwnProperty.call(bundle.scenarios, key)) {
      return bundle.scenarios[key] as T;
    }
  }
  return fallbackScenario;
}
