import { describe, expect, it } from "vitest";
import { connectionFor, ensureConnection, presetConnection, replaceConnection, restoreConnection, restoreConnections } from "./connection";

const openrouter = { id: "openrouter", name: "OpenRouter", kind: "openrouter", baseUrl: "https://openrouter.ai/api/v1", apiKeyEnv: "OPENROUTER_API_KEY" } as const;

describe("presetConnection", () => {
  it("names the connection after the provider and fills its preset endpoint", () => {
    expect(presetConnection("openrouter")).toEqual(openrouter);
    expect(presetConnection("cursor", "cursor-2")).toEqual({ id: "cursor-2", name: "Cursor", kind: "cursor", baseUrl: "", apiKeyEnv: "" });
  });
});

describe("restoreConnection", () => {
  it("reads the string form and the object form of older providers", () => {
    expect(restoreConnection("codex")).toEqual({ id: "codex", name: "Codex App Server", kind: "codex", baseUrl: "", apiKeyEnv: "" });
    expect(restoreConnection({ kind: "openrouter" })).toEqual(openrouter);
    expect(restoreConnection(undefined)).toEqual(presetConnection("cursor"));
    expect(restoreConnection({ kind: "unknown" })).toEqual(presetConnection("cursor"));
  });

  it("keeps id, name and endpoint and drops everything else, above all inline keys", () => {
    const saved = { id: "laptop", name: "LM Studio Laptop", kind: "lmstudio", baseUrl: "http://laptop:1234/v1", apiKeyEnv: "LM_KEY", apiKey: "secret" };
    expect(restoreConnection(saved)).toEqual({ id: "laptop", name: "LM Studio Laptop", kind: "lmstudio", baseUrl: "http://laptop:1234/v1", apiKeyEnv: "LM_KEY" });
    expect(JSON.stringify(restoreConnection(saved))).not.toContain("secret");
  });

  it("falls back to the kind and the product name for a blank id or name", () => {
    expect(restoreConnection({ id: " ", name: "", kind: "ollama" })).toMatchObject({ id: "ollama", name: "Ollama" });
  });
});

describe("restoreConnections", () => {
  it("keeps the first connection of each id and never returns an empty list", () => {
    expect(restoreConnections([openrouter, { ...openrouter, name: "Duplicate" }, "codex"]).map((item) => item.name)).toEqual(["OpenRouter", "Codex App Server"]);
    expect(restoreConnections(undefined)).toEqual([presetConnection("cursor")]);
    expect(restoreConnections([])).toEqual([presetConnection("cursor")]);
  });
});

describe("connectionFor", () => {
  it("finds a connection by id and falls back to the first one", () => {
    const list = [presetConnection("cursor"), openrouter];
    expect(connectionFor(list, "openrouter")).toBe(openrouter);
    expect(connectionFor(list, "missing")).toBe(list[0]);
    expect(connectionFor([], "missing")).toEqual(presetConnection("cursor"));
  });
});

describe("ensureConnection", () => {
  it("reuses the first connection of a kind", () => {
    const list = [presetConnection("cursor"), { ...openrouter, apiKeyEnv: "MY_KEY" }];
    const result = ensureConnection(list, "openrouter");
    expect(result.connections).toBe(list);
    expect(result.connection.apiKeyEnv).toBe("MY_KEY");
  });

  it("adds a preset connection with an unused id when the kind has none", () => {
    const list = [{ ...presetConnection("cursor"), id: "ollama" }];
    const result = ensureConnection(list, "ollama");
    expect(result.connection).toEqual({ ...presetConnection("ollama"), id: "ollama-2" });
    expect(result.connections).toEqual([...list, result.connection]);
  });
});

describe("replaceConnection", () => {
  it("replaces the connection with the same id and appends a new one", () => {
    const list = [presetConnection("cursor"), openrouter];
    const edited = { ...openrouter, apiKeyEnv: "OTHER_KEY" };
    expect(replaceConnection(list, edited)).toEqual([list[0], edited]);
    expect(replaceConnection(list, presetConnection("codex"))).toEqual([...list, presetConnection("codex")]);
  });
});
