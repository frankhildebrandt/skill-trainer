import { z } from "zod";
import { PROVIDER_KINDS, type ProviderKind } from "../provider";
import { isRepoPath } from "./paths";
import { isSkillUri, isUriPrefix } from "./skill-uri";

/** Format version this app reads and writes. */
export const MANIFEST_VERSION = 1;

const text = z.string().trim().min(1);
const count = z.int().positive();
const repoPath = z.string().refine(isRepoPath, "must be a path inside the project, with forward slashes and without ./, ../ or a trailing slash");
const providerKind = z.enum(PROVIDER_KINDS as [ProviderKind, ...ProviderKind[]]);

/** Scenario IDs are lowercase words joined by `-` or `_`; they key the training state. */
export const SCENARIO_ID = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/;

const provider = z.union([
  providerKind,
  z.strictObject({
    kind: providerKind,
    baseUrl: text.optional().describe("API base URL of an OpenAI-compatible endpoint."),
    apiKeyEnv: z.string().optional().describe("Name of the environment variable that holds the API key. Never the key itself."),
  }),
]);

const settings = {
  scope: z.enum(["general", "specific"]).optional().describe("general: keep the skill reusable. specific: it may be fitted to the scenario."),
  target: z.strictObject({
    provider: provider.optional().describe("Inference provider of the session."),
    model: text.optional().describe("Model the skill is trained for."),
  }).optional().describe("What the skill is trained for."),
  optimizer: z.strictObject({ model: text }).optional().describe("Model that proposes skill edits; it runs on the target's provider."),
  training: z.strictObject({
    steps: count.optional(),
    batch: count.optional().describe("Training runs per step."),
    gateRepeats: count.optional().describe("Runs per side of each paired gate."),
    concurrency: count.optional(),
    learningRate: count.optional().describe("Text edits per step."),
    slowUpdate: z.boolean().optional(),
    runBudget: count.nullable().optional().describe("Cap on agent runs per session; null removes the cap."),
  }).optional(),
  timeouts: z.strictObject({ attemptMin: count.optional(), verifySec: count.optional() }).optional(),
  budget: z.strictObject({
    unlimited: z.boolean().optional(),
    maxEditChars: count.optional(),
    maxAddedChars: count.optional(),
    maxFileEdits: count.optional(),
    maxFileChars: count.optional(),
  }).optional().describe("Edit budget of the optimizer."),
};

const verify = z.union([
  z.strictObject({ command: text.describe("Shell command that exits 0 once the task is solved.") }),
  z.strictObject({ mode: z.literal("agent").describe("The target model writes the check script before training.") }),
]);

export const scenarioSchema = z.strictObject({
  id: z.string().regex(SCENARIO_ID).max(64),
  task: text.describe("Main task; the gate always measures this one."),
  extraTasks: z.array(text).optional().describe("Task variants used for training runs only."),
  verify,
  gateOnEmptyRepo: z.boolean().optional().describe("Score baseline and gate in an empty repository."),
});

const skillSchema = z.strictObject({
  uri: z.string().refine(isSkillUri, "must be a URI that ends in /SKILL.md").optional()
    .describe("URI the MCP server serves this skill at, when the source's uriPrefix does not yield it."),
  brief: z.string().optional().describe("What the skill is meant to achieve, in your own words."),
  ...settings,
  scenarios: z.array(scenarioSchema).optional(),
}).superRefine((skill, context) => {
  const seen = new Set<string>();
  (skill.scenarios ?? []).forEach((scenario, index) => {
    if (seen.has(scenario.id)) context.addIssue({ code: "custom", message: `duplicate scenario id "${scenario.id}"`, path: ["scenarios", index, "id"] });
    seen.add(scenario.id);
  });
});

const sourceSchema = z.strictObject({
  path: repoPath.describe("Folder inside the project; every folder with a SKILL.md below it is a skill."),
  mcp: z.strictObject({
    uriPrefix: z.string().refine(isUriPrefix, "must be a URI such as skill://acme without a trailing slash")
      .describe("Prefix of the skill URIs the MCP server serves for this folder (SEP-2640)."),
  }).optional(),
});

/** `.skill-trainer/project.yaml`: where a project's skills live and how each is trained. */
export const manifestSchema = z.strictObject({
  version: z.literal(MANIFEST_VERSION),
  sources: z.array(sourceSchema).optional().describe("Where skills are defined. Without sources the whole project is searched."),
  defaults: z.strictObject(settings).optional().describe("Settings for every skill; a skill overrides them field by field."),
  skills: z.record(repoPath, skillSchema).optional().describe("Per skill folder, relative to the project root."),
});

export type ProjectManifest = z.infer<typeof manifestSchema>;
export type ManifestSource = z.infer<typeof sourceSchema>;
export type ManifestSkill = z.infer<typeof skillSchema>;
export type ManifestScenario = z.infer<typeof scenarioSchema>;
export type ManifestSettings = NonNullable<ProjectManifest["defaults"]>;
export type ManifestProvider = z.infer<typeof provider>;

/** The first few schema violations as `path: message`, for a one-line error. */
export function describeIssues(error: z.ZodError, limit = 4): string {
  const lines = error.issues.slice(0, limit).map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`);
  const more = error.issues.length - lines.length;
  return more > 0 ? `${lines.join("; ")}; +${more}` : lines.join("; ");
}
