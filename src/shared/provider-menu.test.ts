import { describe, expect, it } from "vitest";
import { entryOf, providerEntries } from "./provider-menu";
import { restoreSettings } from "./settings-restore";

describe("provider menu", () => {
  it("shows OpenAI once, with the ChatGPT subscription and the API key as its sign-in choices", () => {
    expect(providerEntries().map((entry) => entry.kinds)).toEqual([
      ["cursor"], ["codex", "openai"], ["anthropic"], ["openrouter"], ["ollama"], ["mlx"], ["lmstudio"], ["compatible"],
    ]);
    expect(entryOf("codex")).toMatchObject({ id: "family:openai", label: "OpenAI", choiceKey: "provider.openaiAuth" });
    expect(entryOf("openai")).toBe(entryOf("codex"));
  });

  it("keeps single providers as their own entry without a sign-in choice", () => {
    expect(entryOf("anthropic")).toEqual({ id: "anthropic", label: "Anthropic Claude", kinds: ["anthropic"] });
    expect(entryOf("compatible")).toEqual({ id: "compatible", labelKey: "provider.custom", label: "OpenAI-compatible", kinds: ["compatible"] });
  });

  it("restores settings saved before the grouping into the OpenAI entry with the matching choice", () => {
    for (const [saved, kind] of [["codex", "codex"], [{ kind: "codex" }, "codex"], [{ kind: "openai", baseUrl: "https://api.openai.com/v1", apiKeyEnv: "OPENAI_API_KEY" }, "openai"]] as const) {
      const [provider] = restoreSettings({ provider: saved })!.connections;
      expect(provider.kind).toBe(kind);
      expect(entryOf(provider.kind).id).toBe("family:openai");
    }
    expect(restoreSettings({ provider: { kind: "openai" } })!.connections).toEqual([
      { id: "openai", name: "OpenAI", kind: "openai", baseUrl: "https://api.openai.com/v1", apiKeyEnv: "OPENAI_API_KEY" },
    ]);
  });
});
