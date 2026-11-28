import { describe, expect, it } from "vitest";
import { presetConnection } from "./connection";
import { DEFAULT_SETTINGS, formFromSettings } from "./settings";
import { resolveRequest, settingsFromRequest } from "./train-request";

const cursor = presetConnection("cursor");
const ollama = { ...presetConnection("ollama"), baseUrl: "http://localhost:11435/v1" };
const form = {
  ...formFromSettings(DEFAULT_SETTINGS),
  target: { connectionId: "ollama", model: "small" },
  optimizer: { connectionId: "ollama", model: "large" },
  steps: 6,
};

describe("resolveRequest", () => {
  it("puts each role's connection into the request", () => {
    const request = resolveRequest(form, [cursor, ollama]);
    expect(request.target).toEqual({ connection: ollama, model: "small" });
    expect(request.optimizer).toEqual({ connection: ollama, model: "large" });
    expect(request.steps).toBe(6);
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
    expect(settings.defaults.steps).toBe(6);
  });

  it("starts a connection list without saved settings", () => {
    expect(settingsFromRequest(null, resolveRequest(form, [ollama])).connections).toEqual([ollama]);
  });
});
