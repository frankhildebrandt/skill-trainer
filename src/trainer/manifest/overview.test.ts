import fs from "node:fs/promises";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { translate } from "../../shared/i18n";
import { presetConnection } from "../../shared/connection";
import type { SessionSummary, TrainRequest } from "../../shared/types";
import { normalizeRequest } from "../config";
import { DEFAULT_SETTINGS, formFromSettings } from "../../shared/settings";
import { tempProject, writeManifestText, writeSkill } from "./fixture";
import { projectOverview } from "./overview";
import { recordTraining } from "./record";
import { statePath } from "./state-file";

const t = (key: Parameters<typeof translate>[1], values?: Parameters<typeof translate>[2]) => translate("en", key, values);

const MANIFEST = `version: 1
sources:
  - path: skills
    mcp: { uriPrefix: skill://acme }
defaults:
  target: { provider: anthropic, model: claude-opus-5-5 }
skills:
  skills/refunds:
    scenarios:
      - id: partial
        task: Implement partial refunds.
        verify: { command: npm test }
  skills/gone:
    scenarios:
      - id: one
        task: Do it.
        verify: { mode: agent }
`;

let root: string;
let cleanup: () => Promise<void>;
let refunds: string;

beforeEach(async () => {
  ({ root, cleanup } = await tempProject());
  refunds = await writeSkill(root, "skills/refunds", "refunds");
  await writeSkill(root, "skills/review", "code-review");
  await writeManifestText(root, MANIFEST);
});

afterEach(() => cleanup());

/** Records a finished fine-tuning of the `partial` scenario, as the app does after a session. */
async function train(overrides: Partial<TrainRequest> = {}, summary: Partial<SessionSummary> = {}): Promise<string | null> {
  const role = { connection: presetConnection("anthropic"), model: "claude-opus-5-5" };
  const config = normalizeRequest({
    ...formFromSettings(DEFAULT_SETTINGS), target: role, optimizer: role,
    workspacePath: root, skillPath: refunds, scenarioId: "partial", task: "Implement partial refunds.", verifyCommand: "npm test", ...overrides,
  });
  const score = { gate: 1, hard: 1, soft: 0, runs: 3, passes: 3, toolCalls: 20.26 };
  const done = { fineTuned: true, cancelled: false, baseline: { ...score, passes: 1 }, best: score, ...summary } as SessionSummary;
  return recordTraining({ config, summary: done, skillRoot: refunds, improved: true, now: new Date("2026-11-28T14:00:00Z") });
}

describe("projectOverview", () => {
  it("lists skills with URI, naming warning and untrained scenarios", async () => {
    const overview = await projectOverview(root, t);
    expect(overview.manifestPath).toBe(path.join(root, ".skill-trainer", "project.yaml"));
    expect(overview.problems).toEqual([]);
    expect(overview.skills.map((skill) => skill.key)).toEqual(["skills/gone", "skills/refunds", "skills/review"]);
    const [gone, trained, review] = overview.skills;
    expect(gone).toMatchObject({ root: null, name: "gone", uri: "skill://acme/gone/SKILL.md" });
    expect(trained).toMatchObject({ root: refunds, name: "refunds", uri: "skill://acme/refunds/SKILL.md", warnings: [] });
    expect(trained?.scenarios).toMatchObject([{ status: "untrained", reasons: [], record: null, scenario: { id: "partial" } }]);
    expect(review).toMatchObject({ scenarios: [], warnings: [{ kind: "nameMismatch", expected: "review", actual: "code-review" }] });
  });

  it("works without a manifest", async () => {
    await fs.rm(path.join(root, ".skill-trainer"), { recursive: true });
    const overview = await projectOverview(root, t);
    expect(overview).toMatchObject({ manifestPath: null, problems: [] });
    expect(overview.skills.map((skill) => [skill.key, skill.uri, skill.scenarios.length])).toEqual([["skills/refunds", null, 0], ["skills/review", null, 0]]);
  });

  it("reports an invalid manifest and still lists the project's skills", async () => {
    await writeManifestText(root, "version: 1\nsources: 5\n");
    const overview = await projectOverview(root, t);
    expect(overview.problems).toHaveLength(1);
    expect(overview.problems[0]).toMatch(/project\.yaml is invalid: sources/);
    expect(overview.manifestPath).not.toBeNull();
    expect(overview.skills).toHaveLength(2);
  });

  it("turns current after training and stale once skill, scenario or target change", async () => {
    expect(await train()).toBe(statePath(root));
    const status = async () => (await projectOverview(root, t)).skills[1]?.scenarios[0];
    expect(await status()).toMatchObject({
      status: "current", reasons: [],
      record: { trainedAt: "2026-11-28T14:00:00.000Z", target: { provider: "anthropic", model: "claude-opus-5-5" },
        baseline: { passes: 1, runs: 3, toolCalls: 20.3 }, best: { passes: 3, runs: 3, toolCalls: 20.3 }, improved: true },
    });

    await fs.writeFile(path.join(refunds, "notes.md"), "edited by hand");
    expect(await status()).toMatchObject({ status: "stale", reasons: ["skill"] });

    await writeManifestText(root, MANIFEST.replace("npm test", "npm run check").replace("claude-opus-5-5", "claude-sonnet-5-5"));
    expect(await status()).toMatchObject({ status: "stale", reasons: ["skill", "scenario", "target"] });
  });

  it("marks a scenario stale when it was trained with a different task than the manifest's", async () => {
    await train({ task: "Something else." });
    expect((await projectOverview(root, t)).skills[1]?.scenarios[0]).toMatchObject({ status: "stale", reasons: ["scenario"] });
  });
});

describe("recordTraining", () => {
  it("records nothing without a scenario, for unknown scenarios and for unfinished sessions", async () => {
    expect(await train({ scenarioId: "" })).toBeNull();
    expect(await train({ scenarioId: "unknown" })).toBeNull();
    expect(await train({}, { cancelled: true })).toBeNull();
    expect(await train({}, { error: "boom" })).toBeNull();
    expect(await train({}, { fineTuned: false })).toBeNull();
    await expect(fs.stat(statePath(root))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("records nothing for a project without a manifest", async () => {
    await fs.rm(path.join(root, ".skill-trainer"), { recursive: true });
    expect(await train()).toBeNull();
  });
});
