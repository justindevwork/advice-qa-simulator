import type {
  ManifestScenarioEntry,
  ScenarioCartridge,
  ScenarioManifest,
} from '../core/types.ts';
import { validateManifest, validateScenarioCartridge } from '../core/validation.ts';
import {
  resolveRuleShiftManifest,
  resolveRuleShiftScenario,
} from '../utils/ruleshiftCartridgeBoot.ts';

/**
 * Fetches static cartridges via relative paths (`./scenarios/...`) so builds run
 * identically on GitHub Pages subpaths and zipped Moodle SCORM 1.2 packages.
 * When a RuleShift v1.0 runtime cartridge bundle (`window.__RULESHIFT_CARTRIDGE_BUNDLE__`)
 * is present for `plancheck`, resolves manifest and scenario payloads immediately
 * without issuing a network fetch.
 */
export async function fetchManifest(): Promise<ScenarioManifest> {
  const injected = resolveRuleShiftManifest<unknown>('plancheck', null);
  if (injected !== null) {
    return validateManifest(injected);
  }
  const response = await fetch('./scenarios/manifest.json', {
    cache: 'no-cache',
  });
  if (!response.ok) {
    throw new Error(`Failed to load the scenario list (HTTP ${response.status}).`);
  }
  const json: unknown = await response.json();
  return validateManifest(json);
}

export async function fetchScenarioCartridge(
  entry: ManifestScenarioEntry
): Promise<ScenarioCartridge> {
  if (!entry.file) {
    throw new Error(`Scenario "${entry.id}" has no scenario file configured.`);
  }
  const injected =
    resolveRuleShiftScenario<unknown>('plancheck', entry.file, null) ??
    resolveRuleShiftScenario<unknown>('plancheck', entry.id, null);
  if (injected !== null) {
    return validateScenarioCartridge(injected, entry);
  }
  const response = await fetch(`./scenarios/${entry.file}`, {
    cache: 'no-cache',
  });
  if (!response.ok) {
    throw new Error(`Failed to load scenario "${entry.id}" (HTTP ${response.status}).`);
  }
  const json: unknown = await response.json();
  return validateScenarioCartridge(json, entry);
}
