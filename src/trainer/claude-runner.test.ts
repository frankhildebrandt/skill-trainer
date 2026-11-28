import type { SDKMessage } from "@anthropic-ai/claude-agent-sdk";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LocalizedError } from "../shared/localized-error";

const sdk = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@anthropic-ai/claude-agent-sdk", () => ({
  query: sdk.query,
  createSdkMcpServer: (options: { name: string }) => ({ type: "sdk", name: options.name }),
  tool: (name: string) => ({ name }),
}));

import { executeClaudeAgent } from "./claude-runner";
import { RunFailure } from "./run-failure";

const init = (apiKeySource = "ANTHROPIC_API_KEY") => ({ type: "system", subtype: "init", apiKeySource }) as unknown as SDKMessage;
const assistant = (content: unknown[]) => ({ type: "assistant", parent_tool_use_id: null, message: { content } }) as unknown as SDKMessage;
const result = (fields: Record<string, unknown>) => ({ type: "result", subtype: "success", is_error: false, result: "", ...fields }) as unknown as SDKMessage;

let cwd: string;
let seen: { prompt: string; options: Record<string, unknown> };

function session(messages: SDKMessage[], between?: (index: number, options: { abortController: AbortController }) => Promise<void>) {
  sdk.query.mockImplementation((params: { prompt: string; options: Record<string, unknown> & { abortController: AbortController } }) => {
    seen = params;
    return (async function* () {
      for (const [index, message] of messages.entries()) {
        yield message;
        await between?.(index, params.options);
      }
    })();
  });
}

function request(fields: Record<string, unknown> = {}) {
  return { cwd, model: "claude-opus-5-5", prompt: "Fix the bug.", signal: new AbortController().signal, timeoutMs: 60_000, apiKeyEnv: "TEST_ANTHROPIC_KEY", ...fields };
}

beforeEach(async () => {
  cwd = await fs.mkdtemp(path.join(os.tmpdir(), "claude-run-"));
  process.env.TEST_ANTHROPIC_KEY = "sk-ant-test";
  sdk.query.mockReset();
});

afterEach(async () => {
  delete process.env.TEST_ANTHROPIC_KEY;
  await fs.rm(cwd, { recursive: true, force: true });
});

describe("executeClaudeAgent", () => {
  it("runs one isolated session with only the API key and returns the trace", async () => {
    session([init(), assistant([{ type: "tool_use", id: "t1", name: "Bash", input: { command: "npm test" } }]), assistant([{ type: "text", text: "Fixed." }]), result({ result: "Fixed." })]);
    const trace = await executeClaudeAgent(request());
    expect(trace).toMatchObject({ status: "finished", finalText: "Fixed.", toolCalls: 1 });
    expect(seen.prompt).toBe("Fix the bug.");
    expect(seen.options).toMatchObject({ cwd, model: "claude-opus-5-5", settingSources: [], persistSession: false });
    const env = seen.options.env as Record<string, string>;
    expect(env).toMatchObject({ ANTHROPIC_API_KEY: "sk-ant-test", CLAUDE_AGENT_SDK_CLIENT_APP: expect.stringMatching(/^skill-trainer\/\d+\.\d+\.\d+/) });
    expect(env).not.toHaveProperty("TEST_ANTHROPIC_KEY");
    await expect(fs.stat(env.CLAUDE_CONFIG_DIR)).rejects.toThrow();
  });

  it("prefixes CLAUDE.md for project runs because project settings are not loaded", async () => {
    await fs.writeFile(path.join(cwd, "CLAUDE.md"), "Run npm test.");
    session([init(), result({ result: "ok" })]);
    await executeClaudeAgent(request({ settingSources: ["project"] }));
    expect(seen.prompt).toBe("Project instructions (CLAUDE.md):\nRun npm test.\n\nFix the bug.");
  });

  it("stops the session when the credential is not the API key", async () => {
    session([init("none"), assistant([{ type: "text", text: "Hi" }]), result({ result: "Hi" })]);
    await expect(executeClaudeAgent(request())).rejects.toEqual(new LocalizedError("anthropic.notApiKey", { source: "none" }));
    expect((seen.options.abortController as AbortController).signal.aborted).toBe(true);
  });

  it("refuses to start without a key", async () => {
    delete process.env.TEST_ANTHROPIC_KEY;
    await expect(executeClaudeAgent(request())).rejects.toEqual(new LocalizedError("provider.missingKey", { name: "TEST_ANTHROPIC_KEY" }));
    expect(sdk.query).not.toHaveBeenCalled();
  });

  it("fails only the run when the turn limit is reached", async () => {
    session([init(), result({ subtype: "error_max_turns", is_error: true, errors: [] })]);
    await expect(executeClaudeAgent(request())).rejects.toBeInstanceOf(RunFailure);
  });

  it("reports the tokens and the SDK cost of the session", async () => {
    const tokens = { inputTokens: 10, outputTokens: 4, cacheReadInputTokens: 30, cacheCreationInputTokens: 0 };
    session([init(), result({ result: "ok", total_cost_usd: 0.02, modelUsage: { "claude-opus-5-5": tokens } })]);
    const onUsage = vi.fn();
    await executeClaudeAgent(request({ onUsage }));
    expect(onUsage).toHaveBeenCalledExactlyOnceWith({ inputTokens: 40, cachedInputTokens: 30, outputTokens: 4, costUsd: 0.02 });
  });

  it("reports the usage of a run that hit a per-run limit", async () => {
    session([init(), result({ subtype: "error_max_turns", is_error: true, errors: [], total_cost_usd: 0.5, modelUsage: {} })]);
    const onUsage = vi.fn();
    await expect(executeClaudeAgent(request({ onUsage }))).rejects.toBeInstanceOf(RunFailure);
    expect(onUsage).toHaveBeenCalledWith(expect.objectContaining({ costUsd: 0.5 }));
  });

  it("classifies the error result the SDK throws after", async () => {
    session([init(), result({ is_error: true, api_error_status: 401, result: "Invalid API key" })], async (index) => {
      if (index === 1) throw new Error("Claude Code returned an error result: Invalid API key");
    });
    await expect(executeClaudeAgent(request())).rejects.toEqual(new LocalizedError("anthropic.keyRejected"));
  });

  it("aborts the SDK session when the run is cancelled and reports it as cancelled", async () => {
    const user = new AbortController();
    session([init(), assistant([{ type: "tool_use", id: "t1", name: "Read", input: { file_path: "a" } }]), result({ result: "late" })], async (index, options) => {
      if (index !== 1) return;
      user.abort();
      expect(options.abortController.signal.aborted).toBe(true);
      throw new Error("Claude Code process aborted by user");
    });
    expect(await executeClaudeAgent(request({ signal: user.signal }))).toMatchObject({ status: "cancelled", toolCalls: 1 });
  });

  it("uses the confined file server instead of built-in tools for empty-repo runs", async () => {
    session([init(), result({ result: "ok" })]);
    await executeClaudeAgent(request({ fs: {} }));
    expect(seen.options).toMatchObject({ tools: [], mcpServers: { skill_trainer: { type: "sdk" } } });
  });
});
