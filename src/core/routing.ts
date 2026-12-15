import type { FeedbackMode, ManifestScenarioEntry, ResolvedRoute, ScenarioManifest } from './types.ts';

/**
 * Returns Hub-visible scenarios:
 * - active: launchable
 * - coming_soon: visible as locked preview
 * - archived: strictly hidden from Hub catalog
 */
export function getHubScenarios(manifest: ScenarioManifest): {
  active: ManifestScenarioEntry[];
  comingSoon: ManifestScenarioEntry[];
  visible: ManifestScenarioEntry[];
} {
  const active = manifest.scenarios.filter((s) => s.status === 'active');
  const comingSoon = manifest.scenarios.filter((s) => s.status === 'coming_soon');
  const visible = manifest.scenarios.filter((s) => s.status !== 'archived');
  return { active, comingSoon, visible };
}

/**
 * Extracts and trims the `?scenario=<id>` parameter from a URL search string.
 */
export function parseScenarioIdFromSearch(search: string): string | null {
  const normalized = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(normalized);
  const value = params.get('scenario');
  if (value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Extracts `?feedback=open` (case-insensitive) from a URL search string.
 * Defaults to `'scaffolded'` (progressive answer reveal) unless explicitly overridden.
 */
export function parseFeedbackModeFromSearch(search: string): FeedbackMode {
  const normalized = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(normalized);
  const value = params.get('feedback')?.trim().toLowerCase();
  return value === 'open' ? 'open' : 'scaffolded';
}

/**
 * Resolves a manifest + optional `?scenario=<id>` into a typed route state.
 */
export function resolveScenarioRoute(
  manifest: ScenarioManifest,
  scenarioParam: string | null
): ResolvedRoute {
  if (!scenarioParam) {
    return { kind: 'hub' };
  }

  const matched = manifest.scenarios.find((entry) => entry.id === scenarioParam);
  if (!matched) {
    return { kind: 'invalid', requestedId: scenarioParam };
  }

  if (matched.status === 'archived') {
    return { kind: 'archived', entry: matched };
  }

  if (matched.status === 'coming_soon') {
    return { kind: 'coming_soon', entry: matched };
  }

  return { kind: 'active', entry: matched };
}

/**
 * Locks workspace header navigation away from Hub when running inside a SCORM 1.2 LMS
 * launched directly into a single-activity `?scenario=<id>` gradebook item.
 */
export function isScormSingleActivityLocked(
  scormActive: boolean,
  initialScenarioParam: string | null
): boolean {
  return scormActive && Boolean(initialScenarioParam && initialScenarioParam.trim().length > 0);
}

