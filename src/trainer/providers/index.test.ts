import { beforeEach, describe, expect, it, vi } from "vitest";
import { PROVIDER_KINDS } from "../../shared/provider";

const mocks = vi.hoisted(() => ({ execute: vi.fn(), models: vi.fn() }));
vi.mock("../openai-runner", () => ({ executeCompatibleAgent: mocks.execute, listCompatibleModels: mocks.models }));

import { codexProvider } from "./codex";
import { cursorProvider } from "./cursor";
import { providerFor } from "./index";

beforeEach(() => {
  mocks.execute.mockReset();
  mocks.models.mockReset();
});

describe("provider registry", () => {
  it("has a provider for every descriptor kind", () => {
    for (const kind of PROVIDER_KINDS) expect(providerFor({ kind }).execute, kind).toBeTypeOf("function");
  });

  it("uses the shared Cursor and Codex providers and gives only sign-in providers a login", () => {
    expect(providerFor({ kind: "cursor" })).toBe(cursorProvider);
    expect(providerFor({ kind: "codex" })).toBe(codexProvider);
    expect(providerFor({ kind: "openai" }).login).toBeUndefined();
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
