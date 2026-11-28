import { describe, expect, it } from "vitest";
import { presetConnection, type Connection } from "../connection";
import type { FormState } from "../form-state";
import { DEFAULT_SETTINGS, DEFAULT_TRAINING, formFromSettings } from "../settings";
import { applyScenario, setupForm } from "./apply";
import { resolveScenario, resolveScenarios, type ResolvedScenario } from "./resolve";
import type { ProjectManifest } from "./types";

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
const cursor = presetConnection("cursor");
const base: FormState = formFromSettings(DEFAULT_SETTINGS);

function scenarioOf(source: ProjectManifest, skill: string, id: string): ResolvedScenario {
  const scenario = resolveScenario(source, skill, id);
  if (!scenario) throw new Error("scenario missing");
  return scenario;
}

describe("resolveScenarios", () => {
  it("merges skill settings over the defaults field by field", () => {
    const scenario = scenarioOf(manifest, "skills/refunds", "partial");
    expect(scenario.settings.target).toEqual({ provider: "anthropic", model: "claude-sonnet-5-5" });
    expect(scenario.settings.training).toEqual({ steps: 1, batch: 3 });
    expect(scenario.brief).toBe("Handle refunds.");
  });

  it("yields nothing for unknown skills and scenarios", () => {
    expect(resolveScenarios(manifest, "skills/unknown")).toEqual([]);
    expect(resolveScenario(manifest, "skills/refunds", "nope")).toBeNull();
  });
});

describe("applyScenario", () => {
  it("fills the form from the scenario and keeps settings the manifest leaves open", () => {
    const form = { ...base, concurrency: 5, workflow: "create" as const, skillName: "old", task: "old task" };
    const applied = applyScenario(form, DEFAULT_TRAINING, [cursor], scenarioOf(manifest, "skills/refunds", "partial"), paths);
    expect(applied.form).toMatchObject({
      workflow: "train", skillName: "", skillBrief: "Handle refunds.", scenarioId: "partial",
      workspacePath: "/repo", skillPath: "/repo/skills/refunds",
      task: "Implement partial refunds.", extraTasks: "Foreign currency",
      verifyMode: "command", verifyCommand: "npm test -- refunds", gateOnEmptyRepo: false,
      steps: 1, trainBatch: 3, concurrency: 5, selectionRepeats: base.selectionRepeats,
    });
  });

  it("records the training values that differ from the defaults as the tab's overrides", () => {
    const form = { ...base, concurrency: 5, overrides: { concurrency: 5 } };
    const applied = applyScenario(form, { ...DEFAULT_TRAINING, steps: 1 }, [cursor], scenarioOf(manifest, "skills/refunds", "partial"), paths);
    expect(applied.form.overrides).toEqual({ trainBatch: 3, concurrency: 5 });
  });

  it("moves both roles to a new connection of the pinned provider", () => {
    const applied = applyScenario(base, DEFAULT_TRAINING, [cursor], scenarioOf(manifest, "skills/refunds", "partial"), paths);
    expect(applied.connections).toEqual([cursor, presetConnection("anthropic")]);
    expect(applied.form.target).toEqual({ connectionId: "anthropic", model: "claude-sonnet-5-5" });
    expect(applied.form.optimizer).toEqual({ connectionId: "anthropic", model: "claude-opus-5-5" });
  });

  it("reuses an existing connection of the pinned provider and keeps the models of roles already on it", () => {
    const claude: Connection = { ...presetConnection("anthropic"), id: "work", name: "Work key" };
    const pinned: ProjectManifest = { version: 1, defaults: { target: { provider: "anthropic" } }, skills: manifest.skills };
    const form = { ...base, target: { connectionId: "work", model: "claude-haiku-5-5" }, optimizer: { connectionId: "cursor", model: "composer-y" } };
    const applied = applyScenario(form, DEFAULT_TRAINING, [cursor, claude], scenarioOf(pinned, "skills/plain", "one"), paths);
    expect(applied.connections).toEqual([cursor, claude]);
    expect(applied.form.target).toEqual({ connectionId: "work", model: "claude-haiku-5-5" });
    expect(applied.form.optimizer).toEqual({ connectionId: "work", model: "claude-haiku-5-5" });
  });

  it("gives roles from another provider the pinned provider's default model", () => {
    const pinned: ProjectManifest = { version: 1, defaults: { target: { provider: "anthropic" } }, skills: manifest.skills };
    const applied = applyScenario(base, DEFAULT_TRAINING, [cursor], scenarioOf(pinned, "skills/plain", "one"), paths);
    expect(applied.form.target.model).toBe("claude-opus-5-5");
    expect(applied.form.optimizer.model).toBe("claude-opus-5-5");
  });

  it("matches a connection by the endpoint details the manifest gives", () => {
    const local: Connection = { ...presetConnection("compatible"), id: "local" };
    const remote = { kind: "compatible" as const, baseUrl: "https://llm.example/v1", apiKeyEnv: "LLM_KEY" };
    const pinned: ProjectManifest = { version: 1, defaults: { target: { provider: remote, model: "big" } }, skills: manifest.skills };
    const applied = applyScenario(base, DEFAULT_TRAINING, [cursor, local], scenarioOf(pinned, "skills/plain", "one"), paths);
    expect(applied.connections[2]).toMatchObject({ id: "compatible", ...remote });
    expect(applied.form.target).toEqual({ connectionId: "compatible", model: "big" });
    const again = applyScenario(base, DEFAULT_TRAINING, applied.connections, scenarioOf(pinned, "skills/plain", "one"), paths);
    expect(again.connections).toBe(applied.connections);
  });

  it("maps an agent-written check and the empty-repository gate", () => {
    const applied = applyScenario(base, DEFAULT_TRAINING, [cursor], scenarioOf(manifest, "skills/refunds", "standalone"), paths);
    expect(applied.form).toMatchObject({ verifyMode: "agent", verifyCommand: "", gateOnEmptyRepo: true, extraTasks: "" });
  });

  it("keeps connections and models of the base form when the manifest pins no target", () => {
    const open: ProjectManifest = { version: 1, defaults: { optimizer: { model: "composer-z" } }, skills: manifest.skills };
    const form = { ...base, target: { connectionId: "cursor", model: "composer-x" }, optimizer: { connectionId: "cursor", model: "composer-y" } };
    const connections = [cursor];
    const applied = applyScenario(form, DEFAULT_TRAINING, connections, scenarioOf(open, "skills/plain", "one"), paths);
    expect(applied.connections).toBe(connections);
    expect(applied.form.target).toEqual({ connectionId: "cursor", model: "composer-x" });
    expect(applied.form.optimizer).toEqual({ connectionId: "cursor", model: "composer-z" });
  });
});

describe("setupForm", () => {
  it("selects the skill and clears what belonged to another one", () => {
    const form = { ...base, workflow: "pretrain" as const, scenarioId: "old", task: "old", extraTasks: "x", verifyCommand: "make", skillBrief: "old", steps: 7 };
    expect(setupForm(form, paths)).toMatchObject({
      workflow: "train", workspacePath: "/repo", skillPath: "/repo/skills/refunds",
      scenarioId: "", task: "", extraTasks: "", verifyCommand: "", skillBrief: "", steps: 7,
    });
  });
});
