import type { ProviderKind } from "../provider";
import type { OptimizerBudget, SkillScope } from "../types";

/**
 * The shape of `.skill-trainer/project.yaml`, written out by hand so that the renderer and the
 * documentation fixtures can use it without the validation library. `schema.ts` validates
 * against it and fails to compile when the two drift apart.
 */
export interface ProjectManifest {
  version: 1;
  /** Where skills are defined. Without sources the whole project is searched. */
  sources?: ManifestSource[];
  /** Settings for every skill; a skill overrides them field by field. */
  defaults?: ManifestSettings;
  /** Per skill folder, relative to the project root. */
  skills?: Record<string, ManifestSkill>;
}

/** A folder whose subfolders with a SKILL.md are skills, and how the MCP server addresses them. */
export interface ManifestSource {
  path: string;
  mcp?: { uriPrefix: string };
}

/** An inference provider: a bare kind, or a kind with the details of its endpoint. */
export type ManifestProvider = ProviderKind | { kind: ProviderKind; baseUrl?: string; apiKeyEnv?: string };

/** Training settings a manifest may pin, for the project or for one skill. */
export interface ManifestSettings {
  scope?: SkillScope;
  target?: { provider?: ManifestProvider; model?: string };
  optimizer?: { model: string };
  training?: {
    steps?: number;
    batch?: number;
    gateRepeats?: number;
    concurrency?: number;
    learningRate?: number;
    slowUpdate?: boolean;
    /** null removes the cap on agent runs. */
    runBudget?: number | null;
  };
  timeouts?: { attemptMin?: number; verifySec?: number };
  budget?: Partial<OptimizerBudget>;
}

/** How a scenario is checked: by a shell command, or by a script the target model writes first. */
export type ManifestVerify = { command: string } | { mode: "agent" };

/** A task with its check; one scenario is trained per session. */
export interface ManifestScenario {
  id: string;
  task: string;
  extraTasks?: string[];
  verify: ManifestVerify;
  gateOnEmptyRepo?: boolean;
}

/** One skill of the manifest: its own settings, its MCP URI and its scenarios. */
export interface ManifestSkill extends ManifestSettings {
  uri?: string;
  brief?: string;
  scenarios?: ManifestScenario[];
}
