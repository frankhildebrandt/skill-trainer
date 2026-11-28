import { describe, expect, it } from "vitest";
import { DEFAULT_BUDGET } from "../shared/budget";
import { presetConnection } from "../shared/connection";
import type { NormalizedTrain } from "./config";
import { restoreSessionRequest, sessionRecord, SESSION_RECORD_VERSION } from "./session-record";

const laptop = { ...presetConnection("lmstudio"), id: "laptop", name: "LM Studio Laptop", baseUrl: "http://laptop:1234/v1" };
const config: NormalizedTrain = {
  target: { connection: laptop, model: "small" }, optimizer: { connection: laptop, model: "large" }, workflow: "train", skillName: "", skillBrief: "", trainAfterDraft: true, budget: DEFAULT_BUDGET, runBudget: 48,
  skillPath: "/tmp/skill", scenarioId: "", workspacePath: "/tmp/project", task: "Build it.", extraTasks: ["Variant A", "Variant B"],
  verifyMode: "command", verifyCommand: "npm test",
  steps: 3, trainBatch: 2, selectionRepeats: 3, concurrency: 2, learningRate: 3, slowUpdate: true,
  gateOnEmptyRepo: false, skillScope: "general", attemptTimeoutMs: 720_000, verifyTimeoutMs: 180_000,
};

describe("sessionRecord", () => {
  it("records both roles with their resolved connection under a version", () => {
    const record = sessionRecord(config);
    expect(record.version).toBe(SESSION_RECORD_VERSION);
    expect(record.target).toEqual({ connection: laptop, model: "small" });
    expect(record.optimizer).toEqual({ connection: laptop, model: "large" });
    expect(record).not.toHaveProperty("connection");
    expect(record).toMatchObject({ extraTasks: ["Variant A", "Variant B"], attemptTimeoutMs: 720_000 });
  });

  it("records separate connections per role", () => {
    const openrouter = presetConnection("openrouter");
    const record = sessionRecord({ ...config, target: { connection: openrouter, model: "qwen/qwen3-32b" } });
    expect(record.target).toEqual({ connection: openrouter, model: "qwen/qwen3-32b" });
    expect(record.optimizer).toEqual({ connection: laptop, model: "large" });
  });

  it("never holds a key value, only the variable name", () => {
    const connection = { ...laptop, apiKeyEnv: "LM_KEY", apiKey: "secret" };
    const leaky = { ...config, target: { connection, model: "small" }, optimizer: { connection, model: "large" } };
    const text = JSON.stringify(sessionRecord(leaky));
    expect(text).toContain("LM_KEY");
    expect(text).not.toContain("secret");
  });
});

describe("restoreSessionRequest", () => {
  it("restores the form of a version 2 record with its named connection", () => {
    const settings = restoreSessionRequest(JSON.parse(JSON.stringify(sessionRecord(config))))!;
    expect(settings.connections).toEqual([laptop]);
    expect(settings.tab).toMatchObject({
      task: "Build it.", extraTasks: "Variant A\nVariant B",
      target: { connectionId: "laptop", model: "small" }, optimizer: { connectionId: "laptop", model: "large" },
    });
    expect(settings.defaults).toMatchObject({ steps: 3, attemptTimeoutMin: 12, verifyTimeoutSec: 180 });
  });

  it("restores separate connections for both roles", () => {
    const openrouter = presetConnection("openrouter");
    const settings = restoreSessionRequest(JSON.parse(JSON.stringify(sessionRecord({ ...config, target: { connection: openrouter, model: "qwen" } }))))!;
    expect(settings.connections).toEqual([openrouter, laptop]);
    expect(settings.tab).toMatchObject({ target: { connectionId: "openrouter", model: "qwen" }, optimizer: { connectionId: "laptop", model: "large" } });
  });

  it("reads the unversioned request of earlier sessions with a provider config", () => {
    const { target, optimizer, ...rest } = config;
    const settings = restoreSessionRequest({ ...rest, provider: { kind: "ollama", baseUrl: "http://localhost:11435/v1", apiKeyEnv: "" }, targetModel: target.model, optimizerModel: optimizer.model })!;
    expect(settings.connections).toEqual([{ ...presetConnection("ollama"), baseUrl: "http://localhost:11435/v1" }]);
    expect(settings.tab).toMatchObject({ extraTasks: "Variant A\nVariant B", target: { connectionId: "ollama", model: "small" } });
    expect(settings.defaults.attemptTimeoutMin).toBe(12);
  });

  it("reads the oldest requests without a provider and with the German task field", () => {
    const settings = restoreSessionRequest({ skillPath: "/tmp/skill", auftrag: "schreibe mir einen operator", attemptTimeoutMs: 600_000 })!;
    expect(settings.connections).toEqual([presetConnection("cursor")]);
    expect(settings.tab.task).toBe("schreibe mir einen operator");
    expect(settings.defaults.attemptTimeoutMin).toBe(10);
  });

  it("refuses values that are no requests and versions newer than this app", () => {
    for (const raw of [null, [], "request", { version: SESSION_RECORD_VERSION + 1 }]) expect(restoreSessionRequest(raw)).toBeNull();
  });
});
