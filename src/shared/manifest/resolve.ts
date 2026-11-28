import type { ManifestScenario, ManifestSettings, ManifestSkill, ProjectManifest } from "./schema";

/** A scenario with the project defaults and its skill's overrides merged into one set of settings. */
export interface ResolvedScenario extends ManifestScenario {
  /** The skill's goal in the author's words; empty when the manifest has none. */
  brief: string;
  settings: ManifestSettings;
}

/** Every scenario of a skill, resolved against the manifest's defaults. Empty for an unknown skill. */
export function resolveScenarios(manifest: ProjectManifest, skillKey: string): ResolvedScenario[] {
  const skill = manifest.skills?.[skillKey];
  if (!skill) return [];
  const settings = mergeSettings(manifest.defaults ?? {}, skill);
  return (skill.scenarios ?? []).map((scenario) => ({ ...scenario, brief: skill.brief?.trim() ?? "", settings }));
}

/** One scenario of a skill, or null when the manifest does not define it. */
export function resolveScenario(manifest: ProjectManifest, skillKey: string, scenarioId: string): ResolvedScenario | null {
  return resolveScenarios(manifest, skillKey).find((scenario) => scenario.id === scenarioId) ?? null;
}

/** Skill settings over project defaults; each group is merged field by field. */
function mergeSettings(defaults: ManifestSettings, skill: ManifestSkill): ManifestSettings {
  return {
    scope: skill.scope ?? defaults.scope,
    target: group(defaults.target, skill.target),
    optimizer: skill.optimizer ?? defaults.optimizer,
    training: group(defaults.training, skill.training),
    timeouts: group(defaults.timeouts, skill.timeouts),
    budget: group(defaults.budget, skill.budget),
  };
}

function group<T extends object>(base: T | undefined, override: T | undefined): T | undefined {
  if (!base || !override) return override ?? base;
  return { ...base, ...override };
}
