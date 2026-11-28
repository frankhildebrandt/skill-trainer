import { describe, expect, it } from "vitest";
import { presetConnection } from "@shared/connection";
import { defaultCandidates, roleCatalog } from "./role-catalog";
import type { ProviderCatalogs } from "./useProviderCatalogs";

const composer = { id: "composer-2.5", label: "Composer 2.5" };
const catalogs: ProviderCatalogs = { cursor: { models: [composer] }, codex: { models: [], error: "codex missing" } };
const endpoint = { models: [{ id: "qwen/qwen3-32b", label: "Qwen3 32B" }], error: "" };

describe("roleCatalog", () => {
  it("uses the shared catalog of a sign-in provider", () => {
    expect(roleCatalog(presetConnection("cursor"), catalogs, endpoint)).toEqual({ models: [composer], error: "", custom: false });
    expect(roleCatalog(presetConnection("codex"), catalogs, endpoint).error).toBe("codex missing");
  });

  it("uses the endpoint listing of a key-based connection and accepts any model ID", () => {
    expect(roleCatalog(presetConnection("openrouter"), catalogs, endpoint)).toEqual({ ...endpoint, custom: true });
  });
});

describe("defaultCandidates", () => {
  it("fills empty roles only from fixed catalogs", () => {
    expect(defaultCandidates(roleCatalog(presetConnection("cursor"), catalogs, endpoint))).toEqual([composer]);
    expect(defaultCandidates(roleCatalog(presetConnection("openrouter"), catalogs, endpoint))).toEqual([]);
  });
});
