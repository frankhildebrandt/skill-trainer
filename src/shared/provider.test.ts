import { describe, expect, it } from "vitest";
import { describeProvider, isSignInProvider, PROVIDER_KINDS, restoreProvider, SIGN_IN_PROVIDERS } from "./provider";

describe("provider descriptors", () => {
  it("lists Cursor and Codex as the sign-in providers and every other kind as key based", () => {
    expect(SIGN_IN_PROVIDERS).toEqual(["cursor", "codex"]);
    for (const kind of PROVIDER_KINDS) {
      expect(describeProvider(kind).auth).toBe(isSignInProvider(kind) ? "signIn" : "apiKeyEnv");
    }
  });

  it("asks for a base URL exactly for the endpoint presets and keeps their defaults", () => {
    expect(PROVIDER_KINDS.filter((kind) => describeProvider(kind).needsBaseUrl)).toEqual(["openai", "openrouter", "ollama", "mlx", "lmstudio", "compatible"]);
    expect(describeProvider("openai")).toMatchObject({ baseUrl: "https://api.openai.com/v1", apiKeyEnv: "OPENAI_API_KEY" });
    expect(describeProvider("openrouter").apiKeyEnv).toBe("OPENROUTER_API_KEY");
  });

  it("describes Anthropic Claude as an API-key provider without base URL or sign-in", () => {
    expect(describeProvider("anthropic")).toEqual({
      label: "Anthropic Claude", auth: "apiKeyEnv", billing: "perToken", needsBaseUrl: false, baseUrl: "", apiKeyEnv: "ANTHROPIC_API_KEY",
      setupHintKey: "form.anthropicSetup", setupDocs: { page: "anbieter-und-abrechnung", anchor: "warum-kein-claude-abo" },
      defaultModel: { id: "claude-opus-5-5", label: "Claude Opus 5.5" },
    });
    expect(restoreProvider({ kind: "anthropic" })).toEqual({ kind: "anthropic", baseUrl: "", apiKeyEnv: "ANTHROPIC_API_KEY" });
  });

  it("bills sign-in providers by subscription, API accounts per token and local servers not at all", () => {
    const billing = Object.fromEntries(PROVIDER_KINDS.map((kind) => [kind, describeProvider(kind).billing]));
    expect(billing).toEqual({
      cursor: "subscription", codex: "subscription", openai: "perToken", anthropic: "perToken", openrouter: "perToken",
      ollama: "local", mlx: "local", lmstudio: "local", compatible: "endpoint",
    });
  });

  it("offers a fallback model only where the catalog always has one", () => {
    expect(describeProvider("cursor").defaultModel).toEqual({ id: "composer-2.5", label: "Composer 2.5" });
    expect(describeProvider("codex").defaultModel).toBeUndefined();
  });

  it("fills preset endpoints when restoring a configuration", () => {
    expect(restoreProvider("codex")).toEqual({ kind: "codex", baseUrl: "", apiKeyEnv: "" });
    expect(restoreProvider({ kind: "ollama" })).toEqual({ kind: "ollama", baseUrl: "http://localhost:11434/v1", apiKeyEnv: "" });
  });
});
