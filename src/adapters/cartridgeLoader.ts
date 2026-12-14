import type {
  ManifestScenarioEntry,
  ScenarioCartridge,
  ScenarioManifest,
} from '../core/types.ts';
import { validateManifest, validateScenarioCartridge } from '../core/validation.ts';

/**
 * Fetches static cartridges via relative paths (`./scenarios/...`) so builds run
 * identically on GitHub Pages subpaths and zipped Moodle SCORM 1.2 packages.
 */
export async function fetchManifest(): Promise<ScenarioManifest> {
  const response = await fetch('./scenarios/manifest.json', {
    cache: 'no-cache',
  });
  if (!response.ok) {
    throw new Error(`Failed to load scenario manifest (HTTP ${response.status}).`);
  }
  const json: unknown = await response.json();
  return validateManifest(json);
}

export async function fetchScenarioCartridge(
  entry: ManifestScenarioEntry
): Promise<ScenarioCartridge> {
  if (!entry.file) {
    throw new Error(`Scenario "${entry.id}" has no cartridge file configured.`);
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
