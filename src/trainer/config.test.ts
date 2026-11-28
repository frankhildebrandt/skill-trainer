import { describe, expect, it } from "vitest";
import { DEFAULT_BUDGET } from "../shared/budget";
import { presetConnection, type Connection } from "../shared/connection";
import { normalizeRequest } from "./config";
import type { TrainRequest } from "../shared/types";

const cursor = presetConnection("cursor");

/** Both roles on one connection, as the training form sends them. */
function roles(connection: Connection, model: string): Pick<TrainRequest, "target" | "optimizer"> {
  return { target: { connection, model }, optimizer: { connection, model } };
}

function request(overrides: Partial<TrainRequest> = {}): TrainRequest {
  return {
    workflow: "train",
    skillName: "",
    skillBrief: "",
    trainAfterDraft: true,
    budget: DEFAULT_BUDGET,
    runBudget: 48,
    skillPath: "/tmp/skill",
    workspacePath: "/tmp/project",
    task: "Baue das Modul.",
    extraTasks: "",
    verifyMode: "command",
    verifyCommand: "npm test",
    ...roles(cursor, "composer-2.5"),
    steps: 1,
    trainBatch: 1,
    selectionRepeats: 1,
    concurrency: 1,
    learningRate: 1,
    slowUpdate: false,
    gateOnEmptyRepo: false,
    skillScope: "general",
    attemptTimeoutMin: 12,
    verifyTimeoutSec: 180,
    ...overrides,
  };
}

describe("normalizeRequest", () => {
  it("resolves each role with its own connection and model", () => {
    expect(normalizeRequest(request()).target).toEqual({ connection: cursor, model: "composer-2.5" });
    const codex = presetConnection("codex");
    expect(normalizeRequest(request(roles(codex, "codex-model")))).toMatchObject({ target: { connection: { kind: "codex" }, model: "codex-model" }, optimizer: { connection: codex } });
  });

  it("lets the target model and the optimizer use separate connections", () => {
    const openrouter = presetConnection("openrouter");
    const anthropic = presetConnection("anthropic");
    const config = normalizeRequest(request({ target: { connection: openrouter, model: "qwen/qwen3-32b" }, optimizer: { connection: anthropic, model: "claude-opus-5-5" } }));
    expect(config.target).toEqual({ connection: openrouter, model: "qwen/qwen3-32b" });
    expect(config.optimizer).toEqual({ connection: anthropic, model: "claude-opus-5-5" });
  });

  it("falls back to the target model only when the optimizer shares its connection", () => {
    expect(normalizeRequest(request({ optimizer: { connection: cursor, model: " " } })).optimizer).toEqual({ connection: cursor, model: "composer-2.5" });
    const separate = request({ optimizer: { connection: presetConnection("codex"), model: "" } });
    expect(() => normalizeRequest(separate, "en")).toThrow(/optimizer/i);
  });

  it("rejects unknown providers in either role", () => {
    const unknown = { ...cursor, kind: "unknown" as never };
    expect(() => normalizeRequest(request(roles(unknown, "m")), "en")).toThrow("Unknown inference provider.");
    expect(() => normalizeRequest(request({ optimizer: { connection: unknown, model: "m" } }), "en")).toThrow("Unknown inference provider.");
  });

  it("never carries an inline key into the session configuration", () => {
    const leaky = { ...presetConnection("openai"), apiKey: "secret" } as Connection;
    expect(JSON.stringify(normalizeRequest(request(roles(leaky, "gpt"))))).not.toContain("secret");
  });
  it("accepts an agent-written check without a user command", () => {
    const config = normalizeRequest(request({ verifyMode: "agent", verifyCommand: "" }));
    expect(config.verifyMode).toBe("agent");
    expect(config.verifyCommand).toBe("");
  });

  it("keeps the scope general by default and accepts a tailored skill", () => {
    expect(normalizeRequest(request()).skillScope).toBe("general");
    expect(normalizeRequest(request({ skillScope: "specific" })).skillScope).toBe("specific");
  });

  it("still requires a command when the user grades with their own", () => {
    expect(() => normalizeRequest(request({ verifyMode: "command", verifyCommand: "  " }))).toThrow(/verification command/);
  });
});

it("accepts larger training schedules when the run budget is raised or removed", () => {
  const larger = request({ steps: 10, trainBatch: 8, selectionRepeats: 5, learningRate: 12 });
  expect(() => normalizeRequest(larger)).toThrow(/run budget/);
  expect(normalizeRequest({ ...larger, runBudget: 205 }).steps).toBe(10);
  expect(normalizeRequest({ ...larger, runBudget: null }).runBudget).toBeNull();
});

it("counts optimizer and check-author calls and both arms of paired gates in the run budget", () => {
  expect(() => normalizeRequest(request({ runBudget: 3, verifyMode: "agent" }))).toThrow(/8 agent runs/);
});

it("requires a project for standalone create and pretraining, but not a test command", () => {
  const draft = request({ workflow: "create", skillName: "new-skill", skillBrief: "Create a reusable helper.", trainAfterDraft: false, workspacePath: "", task: "", verifyCommand: "" });
  expect(() => normalizeRequest(draft)).toThrow(/project folder/);
  const ready = normalizeRequest({ ...draft, workspacePath: "/tmp/project" });
  expect(ready.workflow).toBe("create");
  expect(ready.workspacePath).toBe("/tmp/project");
  expect(normalizeRequest({ ...draft, workflow: "pretrain", workspacePath: "/tmp/project" }).trainAfterDraft).toBe(false);
  expect(() => normalizeRequest({ ...draft, trainAfterDraft: true, workspacePath: "/tmp/project" })).toThrow(/task is missing/);
  expect(() => normalizeRequest({ ...draft, skillName: "../escape", workspacePath: "/tmp/project" })).toThrow(/skill name/);
  expect(() => normalizeRequest({ ...draft, skillBrief: "", workspacePath: "/tmp/project" })).toThrow(/Describe/);
});

it("preserves explicit edit budgets and rejects invalid numeric limits", () => {
  const budget = { unlimited: true, maxEditChars: 50000, maxAddedChars: 200000, maxFileEdits: 30, maxFileChars: 120000 };
  expect(normalizeRequest(request({ budget })).budget).toEqual(budget);
  expect(() => normalizeRequest(request({ budget: { ...budget, maxFileEdits: 0 } }))).toThrow(/File edits/);
  expect(() => normalizeRequest(request({ steps: 1.5 }))).toThrow(/positive integer/);
});


it("localizes validation messages and numeric field labels", () => {
  expect(() => normalizeRequest(request({ steps: 0 }), "fr")).toThrow("Étapes : la valeur doit être un entier positif.");
  expect(() => normalizeRequest(request({ workspacePath: "" }), "nl")).toThrow("Kies de projectmap.");
  expect(() => normalizeRequest(request({ runBudget: 3, verifyMode: "agent" }), "en")).toThrow("up to 8 agent runs");
});
