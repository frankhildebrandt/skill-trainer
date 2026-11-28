import { describe, expect, it } from "vitest";
import { presetConnection } from "./connection";
import { DEFAULT_SETTINGS, DEFAULT_TRAINING, formFromSettings } from "./settings";
import { resolveRequest, settingsFromRequest } from "./train-request";

const cursor = presetConnection("cursor");
const ollama = { ...presetConnection("ollama"), baseUrl: "http://localhost:11435/v1" };
const form = {
  ...formFromSettings(DEFAULT_SETTINGS),
  target: { connectionId: "ollama", model: "small" },
  optimizer: { connectionId: "ollama", model: "large" },
  steps: 6,
  overrides: { steps: 6 },
};

describe("resolveRequest", () => {
  it("puts each role's connection into the request", () => {
    const request = resolveRequest(form, [cursor, ollama]);
    expect(request.target).toEqual({ connection: ollama, model: "small" });
    expect(request.optimizer).toEqual({ connection: ollama, model: "large" });
    expect(request.steps).toBe(6);
  });

  it("sends the resolved training values, not the tab's overrides", () => {
    expect(resolveRequest(form, [ollama])).not.toHaveProperty("overrides");
  });
});

describe("settingsFromRequest", () => {
  it("merges the request's connections into the saved ones and keeps the others", () => {
    const edited = { ...ollama, apiKeyEnv: "LOCAL_KEY" };
    const saved = { ...DEFAULT_SETTINGS, connections: [cursor, ollama] };
    const request = { ...resolveRequest(form, [cursor, ollama]), target: { connection: edited, model: "small" }, optimizer: { connection: edited, model: "large" } };
    const settings = settingsFromRequest(saved, request);
    expect(settings.connections).toEqual([cursor, edited]);
    expect(settings.tab.target).toEqual({ connectionId: "ollama", model: "small" });
  });

  it("keeps the saved defaults and records the request's deviations as overrides", () => {
    const saved = { ...DEFAULT_SETTINGS, defaults: { ...DEFAULT_TRAINING, concurrency: 4 } };
    const settings = settingsFromRequest(saved, { ...resolveRequest(form, [ollama]), concurrency: 4 });
    expect(settings.defaults).toEqual(saved.defaults);
    expect(settings.tab.overrides).toEqual({ steps: 6 });
  });

  it("starts a connection list and the fresh defaults without saved settings", () => {
    const settings = settingsFromRequest(null, resolveRequest(form, [ollama]));
    expect(settings.connections).toEqual([ollama]);
    expect(settings.defaults).toEqual(DEFAULT_TRAINING);
    expect(settings.tab.overrides).toEqual({ steps: 6 });
  });
});
