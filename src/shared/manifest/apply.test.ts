import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../settings";
import { applyScenario, setupForm } from "./apply";
import { resolveScenario, resolveScenarios } from "./resolve";
import type { ProjectManifest } from "./schema";

const manifest: ProjectManifest = {
  version: 1,
  defaults: {
    target: { provider: "anthropic", model: "claude-opus-5-5" },
    optimizer: { model: "claude-opus-5-5" },
    training: { steps: 4, batch: 3 },
  },
  skills: {
    "skills/refunds": {
      brief: "Handle refunds.",
      target: { model: "claude-sonnet-5-5" },
      training: { steps: 1 },
      scenarios: [
        { id: "partial", task: "Implement partial refunds.", extraTasks: ["Foreign currency"], verify: { command: "npm test -- refunds" } },
        { id: "standalone", task: "Build the module from scratch.", verify: { mode: "agent" }, gateOnEmptyRepo: true },
      ],
    },
    "skills/plain": { scenarios: [{ id: "one", task: "Do it.", verify: { command: "make check" } }] },
  },
};

const paths = { workspace: "/repo", skillRoot: "/repo/skills/refunds" };

describe("resolveScenarios", () => {
  it("merges skill settings over the defaults field by field", () => {
    const scenario = resolveScenario(manifest, "skills/refunds", "partial");
    expect(scenario?.settings.target).toEqual({ provider: "anthropic", model: "claude-sonnet-5-5" });
    expect(scenario?.settings.training).toEqual({ steps: 1, batch: 3 });
    expect(scenario?.brief).toBe("Handle refunds.");
  });

  it("yields nothing for unknown skills and scenarios", () => {
    expect(resolveScenarios(manifest, "skills/unknown")).toEqual([]);
    expect(resolveScenario(manifest, "skills/refunds", "nope")).toBeNull();
  });
});

describe("applyScenario", () => {
  it("fills the form from the scenario and keeps settings the manifest leaves open", () => {
    const scenario = resolveScenario(manifest, "skills/refunds", "partial");
    if (!scenario) throw new Error("scenario missing");
    const base = { ...DEFAULT_SETTINGS, concurrency: 5, workflow: "create" as const, skillName: "old", task: "old task" };
    const form = applyScenario(base, scenario, paths);
    expect(form).toMatchObject({
      workflow: "train", skillName: "", skillBrief: "Handle refunds.", scenarioId: "partial",
      workspacePath: "/repo", skillPath: "/repo/skills/refunds",
      task: "Implement partial refunds.", extraTasks: "Foreign currency",
      verifyMode: "command", verifyCommand: "npm test -- refunds", gateOnEmptyRepo: false,
      targetModel: "claude-sonnet-5-5", optimizerModel: "claude-opus-5-5",
      steps: 1, trainBatch: 3, concurrency: 5, selectionRepeats: DEFAULT_SETTINGS.selectionRepeats,
    });
    expect(form.provider.kind).toBe("anthropic");
  });

  it("maps an agent-written check and the empty-repository gate", () => {
    const scenario = resolveScenario(manifest, "skills/refunds", "standalone");
    if (!scenario) throw new Error("scenario missing");
    expect(applyScenario(DEFAULT_SETTINGS, scenario, paths)).toMatchObject({ verifyMode: "agent", verifyCommand: "", gateOnEmptyRepo: true, extraTasks: "" });
  });

  it("keeps provider and models of the base form when the manifest pins no target", () => {
    const open: ProjectManifest = { version: 1, skills: { "skills/plain": manifest.skills?.["skills/plain"] ?? {} } };
    const scenario = resolveScenario(open, "skills/plain", "one");
    if (!scenario) throw new Error("scenario missing");
    const base = { ...DEFAULT_SETTINGS, targetModel: "composer-x", optimizerModel: "composer-y" };
    expect(applyScenario(base, scenario, paths)).toMatchObject({ provider: base.provider, targetModel: "composer-x", optimizerModel: "composer-y" });
  });

  it("drops models of another provider when the manifest switches the provider without naming one", () => {
    const switched: ProjectManifest = { version: 1, defaults: { target: { provider: "anthropic" } }, skills: manifest.skills };
    const scenario = resolveScenario(switched, "skills/plain", "one");
    if (!scenario) throw new Error("scenario missing");
    const form = applyScenario({ ...DEFAULT_SETTINGS, targetModel: "composer-x", optimizerModel: "composer-y" }, scenario, paths);
    expect(form).toMatchObject({ targetModel: "claude-opus-5-5", optimizerModel: "claude-opus-5-5" });
  });
});

describe("setupForm", () => {
  it("selects the skill and clears what belonged to another one", () => {
    const base = { ...DEFAULT_SETTINGS, workflow: "pretrain" as const, scenarioId: "old", task: "old", extraTasks: "x", verifyCommand: "make", skillBrief: "old", steps: 7 };
    expect(setupForm(base, paths)).toMatchObject({
      workflow: "train", workspacePath: "/repo", skillPath: "/repo/skills/refunds",
      scenarioId: "", task: "", extraTasks: "", verifyCommand: "", skillBrief: "", steps: 7,
    });
  });
});
