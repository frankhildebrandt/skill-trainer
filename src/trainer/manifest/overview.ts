import fs from "node:fs/promises";
import path from "node:path";
import type { Translate } from "../../shared/i18n";
import { localizedMessage } from "../../shared/localized-error";
import { providerKindOf } from "../../shared/manifest/apply";
import type { ProjectOverview, ScenarioOverview, SkillOverview, SkillWarning } from "../../shared/manifest/overview";
import { resolveScenarios, type ResolvedScenario } from "../../shared/manifest/resolve";
import { fieldsOfScenario } from "../../shared/manifest/scenario-fields";
import type { ProjectManifest } from "../../shared/manifest/schema";
import { skillPathName } from "../../shared/manifest/skill-uri";
import { emptyState, type ProjectState } from "../../shared/manifest/state";
import { scenarioStatus } from "../../shared/manifest/status";
import type { ProjectSkill } from "../../shared/types";
import { projectRoot } from "../project-skills";
import { loadSkillBundle } from "../skill-bundle";
import { frontmatterName } from "../skill-file";
import { scenarioDigest, skillDigest } from "./digest";
import { discoverSkills, manifestUri, skillKey } from "./discover";
import { loadManifest, manifestPath } from "./load";
import { readState } from "./state-file";

/**
 * Everything the project view shows: the project's skills, their MCP URIs, their scenarios
 * and whether each scenario's last training still describes the project. An unreadable
 * manifest or state file becomes a note in `problems` instead of an error.
 */
export async function projectOverview(workspace: string, t: Translate): Promise<ProjectOverview> {
  const root = await projectRoot(workspace);
  const problems: string[] = [];
  const guarded = async <T>(read: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await read();
    } catch (error) {
      problems.push(localizedMessage(error, t));
      return fallback;
    }
  };
  const manifest = await guarded(() => loadManifest(root), null);
  const state = await guarded(() => readState(root), emptyState());
  const found = await discoverSkills(root, manifest);
  const skills = await Promise.all(found.map((skill) => describeSkill(skill, manifest, state)));
  const keys = new Set(skills.map((skill) => skill.key));
  const missing = Object.keys(manifest?.skills ?? {}).filter((key) => !keys.has(key)).map((key) => missingSkill(key, manifest, state));
  return {
    workspace: root,
    manifestPath: (await exists(manifestPath(root))) ? manifestPath(root) : null,
    problems,
    skills: [...skills, ...missing].sort((left, right) => left.key.localeCompare(right.key)),
  };
}

/** A skill found on disk with its URI, naming warning and scenario statuses. */
async function describeSkill(skill: ProjectSkill, manifest: ProjectManifest | null, state: ProjectState): Promise<SkillOverview> {
  const key = skillKey(skill);
  const bundle = await loadSkillBundle(skill.root);
  const uri = manifestUri(manifest, key);
  return {
    key,
    root: skill.root,
    name: skill.name,
    uri,
    warnings: key === "." && !uri ? [] : nameWarnings(uri, skill.root, frontmatterName(bundle.document)),
    scenarios: scenariosOf(manifest, state, key, skillDigest(bundle.files)),
  };
}

/** A skill the manifest names whose folder has no SKILL.md. */
function missingSkill(key: string, manifest: ProjectManifest | null, state: ProjectState): SkillOverview {
  return { key, root: null, name: path.posix.basename(key), uri: manifestUri(manifest, key), warnings: [], scenarios: scenariosOf(manifest, state, key, "") };
}

function scenariosOf(manifest: ProjectManifest | null, state: ProjectState, key: string, digest: string): ScenarioOverview[] {
  if (!manifest) return [];
  return resolveScenarios(manifest, key).map((scenario) => {
    const record = state.skills[key]?.[scenario.id];
    const snapshot = { skillDigest: digest, scenarioDigest: scenarioDigest(fieldsOfScenario(scenario)), target: pinnedTarget(scenario) };
    return { scenario, record: record ?? null, ...scenarioStatus(snapshot, record) };
  });
}

/** Provider kind and model the manifest fixes for a scenario; open fields stay undefined. */
function pinnedTarget(scenario: ResolvedScenario): { provider?: string; model?: string } {
  const target = scenario.settings.target;
  return { provider: target?.provider ? providerKindOf(target.provider) : undefined, model: target?.model };
}

/**
 * SEP-2640 and Agent Skills require the frontmatter `name` to equal the last segment of the
 * skill path: the URI's when the manifest maps one, else the folder's name. A project whose
 * root is the skill is exempt without a URI, because its folder name is arbitrary.
 */
function nameWarnings(uri: string | null, root: string, actual: string | null): SkillWarning[] {
  const expected = (uri ? skillPathName(uri) : null) ?? path.basename(root);
  return actual === expected ? [] : [{ kind: "nameMismatch", expected, actual }];
}

async function exists(file: string): Promise<boolean> {
  return Boolean(await fs.stat(file).catch(() => null));
}
