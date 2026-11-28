import { describe, expect, it } from "vitest";
import { presetConnection } from "./connection";
import { DEFAULT_SETTINGS, DEFAULT_TAB, DEFAULT_TRAINING, SETTINGS_VERSION, settingsFile } from "./settings";
import { restoreSettings } from "./settings-restore";

/** A flat form as version 1 of the app saved it in `settings.json`. */
const flatForm = {
  provider: { kind: "openrouter", baseUrl: "https://openrouter.ai/api/v1", apiKeyEnv: "MY_ROUTER_KEY" },
  workflow: "pretrain", skillName: "", skillBrief: "Keep tests green.", trainAfterDraft: false,
  budget: { unlimited: true, maxEditChars: 50000, maxAddedChars: 200000, maxFileEdits: 30, maxFileChars: 120000 }, runBudget: null,
  skillPath: "/tmp/skill", workspacePath: "/tmp/project", task: "Baue das Modul.", extraTasks: "eine Variante",
  verifyMode: "command", verifyCommand: "npm test", targetModel: "small-model", optimizerModel: "strong-model",
  steps: 4, trainBatch: 4, selectionRepeats: 2, concurrency: 3, learningRate: 5, slowUpdate: false,
  gateOnEmptyRepo: true, skillScope: "specific", attemptTimeoutMin: 20, verifyTimeoutSec: 90,
};

describe("restoreSettings from the flat version 1 form", () => {
  it("splits a saved form into connection, defaults and assignment", () => {
    const settings = restoreSettings(flatForm)!;
    expect(settings.version).toBe(SETTINGS_VERSION);
    expect(settings.connections).toEqual([{ id: "openrouter", name: "OpenRouter", kind: "openrouter", baseUrl: "https://openrouter.ai/api/v1", apiKeyEnv: "MY_ROUTER_KEY" }]);
    expect(settings.defaults).toEqual({
      budget: flatForm.budget, runBudget: null, steps: 4, trainBatch: 4, selectionRepeats: 2, concurrency: 3,
      learningRate: 5, slowUpdate: false, attemptTimeoutMin: 20, verifyTimeoutSec: 90,
    });
    expect(settings.tab).toEqual({
      workflow: "pretrain", skillName: "", skillBrief: "Keep tests green.", trainAfterDraft: false,
      skillPath: "/tmp/skill", workspacePath: "/tmp/project", scenarioId: "", task: "Baue das Modul.", extraTasks: "eine Variante",
      verifyMode: "command", verifyCommand: "npm test", gateOnEmptyRepo: true, skillScope: "specific",
      target: { connectionId: "openrouter", model: "small-model" },
      optimizer: { connectionId: "openrouter", model: "strong-model" },
      overrides: {},
    });
  });

  it("reads the original string form of the provider and keeps older settings on Cursor", () => {
    expect(restoreSettings({ provider: "codex", targetModel: "codex-model" })).toMatchObject({
      connections: [presetConnection("codex")],
      tab: { target: { connectionId: "codex", model: "codex-model" }, optimizer: { connectionId: "codex", model: "" } },
    });
    expect(restoreSettings({})!.connections).toEqual([presetConnection("cursor")]);
    expect(restoreSettings({ provider: "unknown" })!.connections).toEqual([presetConnection("cursor")]);
    expect(restoreSettings({ provider: { kind: "codex" } })!.connections).toEqual([presetConnection("codex")]);
  });

  it("fills preset endpoints and never keeps an inline key", () => {
    expect(restoreSettings({ provider: { kind: "ollama" } })!.connections[0]).toMatchObject({ baseUrl: "http://localhost:11434/v1", apiKeyEnv: "" });
    const settings = restoreSettings({ provider: { kind: "compatible", baseUrl: "https://example.test/api/v1", apiKeyEnv: "MY_KEY", apiKey: "secret" } })!;
    expect(settings.connections[0]).toEqual({ id: "compatible", name: "OpenAI-compatible", kind: "compatible", baseUrl: "https://example.test/api/v1", apiKeyEnv: "MY_KEY" });
    expect(JSON.stringify(settings)).not.toContain("secret");
  });

  it("uses the provider's default model for missing or blank models", () => {
    expect(restoreSettings({})!.tab.target).toEqual({ connectionId: "cursor", model: "composer-2.5" });
    expect(restoreSettings({ targetModel: " ", optimizerModel: "default" })!.tab).toMatchObject({
      target: { model: "composer-2.5" }, optimizer: { model: "default" },
    });
  });

  it("fills every field that older versions lacked with its default", () => {
    const settings = restoreSettings({ skillPath: "/tmp/skill", task: "Build it." })!;
    expect(settings.tab).toMatchObject({ workflow: "train", skillName: "", skillBrief: "", trainAfterDraft: true, skillScope: "general" });
    expect(settings.defaults).toEqual(DEFAULT_TRAINING);
  });

  it("restores workflow, unlimited budgets and draft-only settings", () => {
    const budget = { unlimited: true, maxEditChars: 50000, maxAddedChars: 200000, maxFileEdits: 30, maxFileChars: 120000 };
    const settings = restoreSettings({ workflow: "create", skillName: "my-skill", skillBrief: "A reusable skill.", trainAfterDraft: false, budget, runBudget: null })!;
    expect(settings.tab).toMatchObject({ workflow: "create", skillName: "my-skill", skillBrief: "A reusable skill.", trainAfterDraft: false });
    expect(settings.defaults).toMatchObject({ budget, runBudget: null });
  });

  it("migrates the German task field and prefers the current name", () => {
    expect(restoreSettings({ auftrag: "Baue das Modul." })!.tab.task).toBe("Baue das Modul.");
    expect(restoreSettings({ task: "Build the module.", auftrag: "Baue das Modul." })!.tab.task).toBe("Build the module.");
    expect(restoreSettings({ task: "  ", auftrag: "Baue das Modul." })!.tab.task).toBe("Baue das Modul.");
    expect(restoreSettings({ auftrag: "Baue das Modul." })!.tab).not.toHaveProperty("auftrag");
  });

  it("reads an older session request with timeouts in milliseconds and extra tasks as a list", () => {
    const settings = restoreSettings({
      skillPath: "/Users/frank/Projects/training/neti-operator-unit", workspacePath: "/Users/frank/Projects/training/neti",
      auftrag: "schreibe mir einen operator", extraTasks: ["MySQL/MariaDB", " ", "PostgreSQL"], verifyMode: "agent", verifyCommand: "",
      targetModel: "composer-2.5", optimizerModel: "default", steps: 2, trainBatch: 5, selectionRepeats: 2, concurrency: 3,
      learningRate: 3, slowUpdate: false, gateOnEmptyRepo: true, attemptTimeoutMs: 720000, verifyTimeoutMs: 180000,
    })!;
    expect(settings.tab).toMatchObject({ extraTasks: "MySQL/MariaDB\nPostgreSQL", verifyMode: "agent", gateOnEmptyRepo: true, task: "schreibe mir einen operator" });
    expect(settings.defaults).toMatchObject({ attemptTimeoutMin: 12, verifyTimeoutSec: 180, trainBatch: 5 });
    expect(settings.defaults).not.toHaveProperty("attemptTimeoutMs");
  });

  it("prefers current timeout fields and rounds millisecond timeouts to at least one unit", () => {
    expect(restoreSettings({ attemptTimeoutMin: 3, attemptTimeoutMs: 720000 })!.defaults.attemptTimeoutMin).toBe(3);
    expect(restoreSettings({ attemptTimeoutMs: 1000, verifyTimeoutMs: 10 })!.defaults).toMatchObject({ attemptTimeoutMin: 1, verifyTimeoutSec: 1 });
  });
});

describe("restoreSettings from version 2", () => {
  it("round-trips saved settings unchanged", () => {
    const connections = [presetConnection("cursor"), { ...presetConnection("lmstudio"), id: "laptop", name: "LM Studio Laptop", baseUrl: "http://laptop:1234/v1" }];
    const tab = { ...DEFAULT_TAB, target: { connectionId: "laptop", model: "qwen" }, optimizer: { connectionId: "laptop", model: "qwen" }, overrides: { steps: 7 } };
    const settings = settingsFile(connections, { ...DEFAULT_TRAINING, concurrency: 5 }, tab);
    expect(restoreSettings(JSON.parse(JSON.stringify(settings)))).toEqual(settings);
  });

  it("reads a version 2 file without overrides as a tab that follows the defaults", () => {
    const tab = Object.fromEntries(Object.entries(DEFAULT_TAB).filter(([key]) => key !== "overrides"));
    expect(restoreSettings({ ...DEFAULT_SETTINGS, tab })!.tab.overrides).toEqual({});
  });

  it("drops invalid overrides and those equal to the defaults", () => {
    const defaults = { ...DEFAULT_TRAINING, steps: 4 };
    const saved = { ...DEFAULT_SETTINGS, defaults, tab: { ...DEFAULT_TAB, overrides: { steps: 4, concurrency: "x", trainBatch: 6 } } };
    expect(restoreSettings(saved)!.tab.overrides).toEqual({ trainBatch: 6 });
  });

  it("points roles with an unknown connection to the first connection", () => {
    const saved = { ...DEFAULT_SETTINGS, tab: { ...DEFAULT_SETTINGS.tab, target: { connectionId: "gone", model: "m" } } };
    expect(restoreSettings(saved)!.tab.target).toEqual({ connectionId: "cursor", model: "m" });
  });

  it("drops inline keys and unknown fields", () => {
    const saved = { ...DEFAULT_SETTINGS, connections: [{ ...presetConnection("openai"), apiKey: "secret" }], extra: true };
    const restored = restoreSettings(saved)!;
    expect(JSON.stringify(restored)).not.toContain("secret");
    expect(restored).not.toHaveProperty("extra");
  });

  it("repairs invalid values with defaults", () => {
    const saved = { version: 2, connections: "none", defaults: { steps: "many", runBudget: null }, tab: { workflow: "dance", verifyMode: "agent" } };
    const restored = restoreSettings(saved)!;
    expect(restored.connections).toEqual([presetConnection("cursor")]);
    expect(restored.defaults).toEqual({ ...DEFAULT_TRAINING, runBudget: null });
    expect(restored.tab).toEqual({ ...DEFAULT_SETTINGS.tab, verifyMode: "agent" });
  });
});

describe("restoreSettings refuses", () => {
  it("values that are no settings and versions newer than this app", () => {
    for (const raw of [null, "settings", 3, [], { version: SETTINGS_VERSION + 1 }, { version: "2" }, { version: 0 }]) {
      expect(restoreSettings(raw)).toBeNull();
    }
  });
});
