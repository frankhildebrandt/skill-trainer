import { beforeEach, describe, expect, it, vi } from "vitest";
import { PROVIDER_KINDS } from "../../shared/provider";

const mocks = vi.hoisted(() => ({ execute: vi.fn(), models: vi.fn(), claude: vi.fn() }));
vi.mock("../openai-runner", () => ({ executeCompatibleAgent: mocks.execute, listCompatibleModels: mocks.models }));
vi.mock("../claude-runner", () => ({ executeClaudeAgent: mocks.claude }));

import { codexProvider } from "./codex";
import { cursorProvider } from "./cursor";
import { providerFor } from "./index";

beforeEach(() => {
  mocks.execute.mockReset();
  mocks.models.mockReset();
  mocks.claude.mockReset();
});

describe("provider registry", () => {
  it("has a provider for every descriptor kind", () => {
    for (const kind of PROVIDER_KINDS) expect(providerFor({ kind }).execute, kind).toBeTypeOf("function");
  });

  it("uses the shared Cursor and Codex providers and gives only sign-in providers a login", () => {
    expect(providerFor({ kind: "cursor" })).toBe(cursorProvider);
    expect(providerFor({ kind: "codex" })).toBe(codexProvider);
    expect(providerFor({ kind: "openai" }).login).toBeUndefined();
    expect(providerFor({ kind: "anthropic" }).login).toBeUndefined();
  });

  it("runs Anthropic Claude with the configured key variable, falling back to ANTHROPIC_API_KEY", async () => {
    const signal = new AbortController().signal;
    const run = { cwd: "/tmp", model: "claude-opus-5-5", prompt: "p", signal, timeoutMs: 1 };
    await providerFor({ kind: "anthropic", apiKeyEnv: "WORK_ANTHROPIC_KEY" }).execute(run);
    await providerFor({ kind: "anthropic", apiKeyEnv: " " }).execute(run);
    expect(mocks.claude.mock.calls.map(([input]) => input.apiKeyEnv)).toEqual(["WORK_ANTHROPIC_KEY", "ANTHROPIC_API_KEY"]);
    expect((await providerFor({ kind: "anthropic" }).listModels())[0]).toEqual({ id: "claude-opus-5-5", label: "Claude Opus 5.5" });
  });

  it("reports a missing Anthropic key with the variable name instead of a login", async () => {
    delete process.env.MISSING_ANTHROPIC_KEY;
    const status = await providerFor({ kind: "anthropic", apiKeyEnv: "MISSING_ANTHROPIC_KEY" }).authStatus((key, values) => `${key}:${values?.name}`);
    expect(status).toEqual({ state: "logged-out", email: null, via: "none", message: "provider.missingKey:MISSING_ANTHROPIC_KEY" });
  });

  it("binds endpoint providers to their configuration with presets filled in", async () => {
    const signal = new AbortController().signal;
    mocks.models.mockResolvedValue([]);
    await providerFor({ kind: "ollama" }).listModels();
    expect(mocks.models).toHaveBeenCalledWith({ kind: "ollama", baseUrl: "http://localhost:11434/v1", apiKeyEnv: "" });
    const custom = { kind: "compatible" as const, baseUrl: "http://localhost:9000/v1", apiKeyEnv: "" };
    await providerFor(custom).execute({ cwd: "/tmp", model: "m", prompt: "p", signal, timeoutMs: 1 });
    expect(mocks.execute).toHaveBeenCalledWith(expect.objectContaining({ provider: custom, model: "m" }));
  });
});
