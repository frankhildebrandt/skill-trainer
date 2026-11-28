import type { ResolvedScenario } from "./resolve";
import type { ScenarioRecord } from "./state";
import type { ScenarioStatus, StaleReason } from "./status";

/** A scenario of a skill with its training status. */
export interface ScenarioOverview {
  scenario: ResolvedScenario;
  status: ScenarioStatus;
  reasons: StaleReason[];
  record: ScenarioRecord | null;
}

/** `nameMismatch`: the frontmatter `name` differs from the name SEP-2640 and Agent Skills require. */
export type SkillWarning = { kind: "nameMismatch"; expected: string; actual: string | null };

/** One skill of a project: where it lives, how the MCP server addresses it and what was trained. */
export interface SkillOverview {
  /** Skill folder relative to the project root, with forward slashes; the manifest's key. */
  key: string;
  /** Absolute skill folder; null when the manifest names a folder that has no SKILL.md. */
  root: string | null;
  name: string;
  /** SEP-2640 URI of the skill's SKILL.md, when the manifest maps it. */
  uri: string | null;
  warnings: SkillWarning[];
  scenarios: ScenarioOverview[];
}

/** Everything the project view shows: the skills of a project and what the manifest says about them. */
export interface ProjectOverview {
  workspace: string;
  /** Absolute path of the manifest; null when the project has none. */
  manifestPath: string | null;
  /** Localized notes about an unreadable manifest or state file. */
  problems: string[];
  skills: SkillOverview[];
}
