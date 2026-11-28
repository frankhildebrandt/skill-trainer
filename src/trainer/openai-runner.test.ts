import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { endpoint, executeCompatibleAgent, listCompatibleModels } from "./openai-runner";
import { deriveFieldsWithCompatible, proposeWithCompatible } from "./compatible-runner";
import type { ExecuteRequest } from "./attempt";
import { childEnv } from "./child-env";
import { isRunFailure } from "./run-failure";

const provider = { kind: "compatible" as const, baseUrl: "http://localhost:8000/v1/", apiKeyEnv: "" };
let root: string;
const fetchMock = vi.fn();
beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), "compatible-runner-"));
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(async () => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); await fs.rm(root, { recursive: true, force: true }); });
function input(extra: Partial<ExecuteRequest> = {}) {
  return { cwd: root, model: "local-model", prompt: "Do the task", signal: new AbortController().signal, timeoutMs: 5000, provider, ...extra };
}
function reply(content: string | null, tool_calls?: unknown[], finish_reason = tool_calls ? "tool_calls" : "stop") {
  return { ok: true, json: async () => ({ choices: [{ message: { role: "assistant", content, tool_calls }, finish_reason }] }) };
}
function tool(name: string, args: unknown, id = "call-1") {
  return { id, type: "function", function: { name, arguments: JSON.stringify(args) } };
}
function sent(index = 0) { return JSON.parse(fetchMock.mock.calls[index]![1].body); }

describe("compatible endpoints", () => {
  it("preserves version and proxy prefixes and rejects credentials and non-HTTP URLs", () => {
    expect(endpoint({ kind: "openrouter" }, "models")).toBe("https://openrouter.ai/api/v1/models");
    expect(endpoint(provider, "chat/completions")).toBe("http://localhost:8000/v1/chat/completions");
    for (const baseUrl of ["file:///tmp", "http://user:password@localhost/v1", "http://localhost/v1?key=secret", "http://localhost/v1#fragment"]) {
      expect(() => endpoint({ ...provider, baseUrl }, "models")).toThrow();
    }
  });
  it("requires HTTPS unless the endpoint is on the loopback interface", () => {
    for (const baseUrl of ["http://localhost:1234/v1", "http://127.0.0.1:8080/v1", "http://[::1]:8000/v1", "https://llm.example.com/v1"]) {
      expect(() => endpoint({ ...provider, baseUrl }, "models")).not.toThrow();
    }
    for (const baseUrl of ["http://llm.example.com/v1", "http://192.168.1.5:8000/v1", "http://localhost.example.com/v1"]) {
      expect(() => endpoint({ ...provider, baseUrl }, "models")).toThrow(/HTTPS/);
    }
  });
  it("rejects malformed key variable names before reading the environment", async () => {
    for (const apiKeyEnv of ["path", "PATH", "MY-KEY", "1KEY", "KEY NAME"]) {
      await expect(listCompatibleModels({ ...provider, apiKeyEnv })).rejects.toThrow(/Invalid environment variable name/);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("keeps the configured key variable out of child processes", async () => {
    vi.stubEnv("LOCAL_LLM_KEY", "test-secret");
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ data: [] }) });
    await listCompatibleModels({ ...provider, apiKeyEnv: "LOCAL_LLM_KEY" });
    expect(childEnv()).not.toHaveProperty("LOCAL_LLM_KEY");
  });
  it("loads model IDs and names using the configured key without sending it in the URL", async () => {
    vi.stubEnv("TEST_MODEL_KEY", "test-secret");
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ data: [{ id: "a", name: "Model A" }, { id: "b" }, { name: "invalid" }] }) });
    expect(await listCompatibleModels({ ...provider, apiKeyEnv: "TEST_MODEL_KEY" })).toEqual([{ id: "a", label: "Model A" }, { id: "b", label: "b" }]);
    expect(fetchMock.mock.calls[0]![1].headers.Authorization).toBe("Bearer test-secret");
    expect(fetchMock.mock.calls[0]![0]).not.toContain("test-secret");
  });
  it("fails before making a request if a configured key is missing", async () => {
    vi.stubEnv("TEST_MODEL_KEY", "");
    await expect(listCompatibleModels({ ...provider, apiKeyEnv: "TEST_MODEL_KEY" })).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("routes a non-Cursor training run through chat completions and executes file tools", async () => {
    fetchMock.mockResolvedValueOnce(reply(null, [tool("write_file", { path: "src/result.txt", content: "done" })])).mockResolvedValueOnce(reply("Finished"));
    const result = await executeCompatibleAgent(input());
    expect(await fs.readFile(path.join(root, "src/result.txt"), "utf8")).toBe("done");
    expect(result).toMatchObject({ status: "finished", finalText: "Finished", toolCalls: 1 });
    expect(sent(1).messages.at(-1)).toMatchObject({ role: "tool", tool_call_id: "call-1", content: "Written" });
    expect(sent().model).toBe("local-model");
    expect(fetchMock.mock.calls[0]![1].headers).not.toHaveProperty("Authorization");
  });
  it("restricts draft analysis to read tools, including hallucinated writes", async () => {
    await fs.writeFile(path.join(root, "source.txt"), "original");
    fetchMock.mockResolvedValueOnce(reply(null, [tool("read_file", { path: "source.txt" }), tool("write_file", { path: "source.txt", content: "changed" }, "call-2")])).mockResolvedValueOnce(reply("Read"));
    await executeCompatibleAgent({ ...input(), readOnly: true });
    expect(sent().tools.map((row: any) => row.function.name)).toEqual(["list_files", "read_file"]);
    expect(sent(1).messages.at(-1).content).toContain("unavailable");
    expect(await fs.readFile(path.join(root, "source.txt"), "utf8")).toBe("original");
  });
  it("blocks escaping file paths and symlinks and omits shell on empty-repository runs", async () => {
    await fs.symlink(os.tmpdir(), path.join(root, "outside"));
    fetchMock.mockResolvedValueOnce(reply(null, [tool("read_file", { path: "../secret" }), tool("read_file", { path: "outside/secret" }, "call-2")])).mockResolvedValueOnce(reply("Stopped"));
    await executeCompatibleAgent({ ...input(), fs: {} as never });
    expect(sent().tools.some((row: any) => row.function.name === "run_command")).toBe(false);
    expect(sent(1).messages.slice(-2).map((row: any) => row.content)).toEqual(["Path outside workspace", "Symlink paths are unavailable"]);
  });
  it("refuses git metadata in file tools", async () => {
    fetchMock.mockResolvedValueOnce(reply(null, [tool("write_file", { path: ".git/config", content: "[core]" }), tool("read_file", { path: ".GIT\\config" }, "call-2")])).mockResolvedValueOnce(reply("Stopped"));
    await executeCompatibleAgent({ ...input(), fs: {} as never });
    expect(sent(1).messages.slice(-2).map((row: any) => row.content)).toEqual([".git paths are reserved for the harness", ".git paths are reserved for the harness"]);
    await expect(fs.stat(path.join(root, ".git"))).rejects.toThrow();
  });
  it("executes commands and reports activity and the tool count", async () => {
    const activity = vi.fn();
    fetchMock.mockResolvedValueOnce(reply(null, [tool("run_command", { command: "printf hello" })])).mockResolvedValueOnce(reply("Done"));
    expect(await executeCompatibleAgent({ ...input(), onActivity: activity })).toMatchObject({ toolCalls: 1 });
    expect(sent(1).messages.at(-1).content).toBe("Exit: 0\nhello");
    expect(activity).toHaveBeenCalledWith(expect.objectContaining({ op: "tool", status: "completed" }));
  });
  it("uses the selected provider for skill-field analysis without tools", async () => {
    fetchMock.mockResolvedValue(reply('{"goal":"Goal","task":"Task"}'));
    expect(await deriveFieldsWithCompatible({ provider, model: "local", skill: "skill", files: [], signal: input().signal })).toEqual({ goal: "Goal", task: "Task" });
    expect(sent()).not.toHaveProperty("tools");
  });
  it("reports the usage of an analysis and of its retry", async () => {
    const answer = (content: string) => ({ ok: true, json: async () => ({ ...await reply(content).json(), usage: { prompt_tokens: 5, completion_tokens: 1 } }) });
    fetchMock.mockResolvedValueOnce(answer("not json")).mockResolvedValueOnce(answer('{"goal":"Goal","task":"Task"}'));
    const onUsage = vi.fn();
    await deriveFieldsWithCompatible({ provider, model: "local", skill: "skill", files: [], signal: input().signal, onUsage });
    expect(onUsage).toHaveBeenCalledTimes(2);
  });
  it("drafts through the configured provider after reading the repository", async () => {
    await fs.writeFile(path.join(root, "source.txt"), "project context");
    const proposal = { reasoning: "Use the project context", edits: [{ op: "append", content: "Read source.txt first." }], slow: null };
    fetchMock.mockResolvedValueOnce(reply(null, [tool("read_file", { path: "source.txt" })]))
      .mockResolvedValueOnce(reply(JSON.stringify(proposal)));
    const result = await proposeWithCompatible({
      provider, model: "local-optimizer", workspacePath: root,
      skill: "# Skill", files: [{ path: "SKILL.md", text: "# Skill" }],
      kind: "pretrain", learningRate: 1, train: [], rejected: [], emptyGate: false,
      skillScope: "general", task: "Improve the skill", signal: input().signal,
    });
    expect(result.reasoning).toBe(proposal.reasoning);
    expect(sent().model).toBe("local-optimizer");
    expect(sent(1).messages.at(-1).content).toBe("project context");
    expect(sent().tools.map((row: any) => row.function.name)).toEqual(["list_files", "read_file"]);
  });
  it("sums the usage of every reply and reports it once", async () => {
    const withUsage = (response: ReturnType<typeof reply>, usage: unknown) => ({ ...response, json: async () => ({ ...await response.json(), usage }) });
    fetchMock.mockResolvedValueOnce(withUsage(reply(null, [tool("list_files", { path: "." })]), { prompt_tokens: 100, completion_tokens: 10 }))
      .mockResolvedValueOnce(withUsage(reply("Done"), { prompt_tokens: 150, completion_tokens: 5, prompt_tokens_details: { cached_tokens: 100 } }));
    const onUsage = vi.fn();
    await executeCompatibleAgent(input({ onUsage }));
    expect(onUsage).toHaveBeenCalledExactlyOnceWith({ inputTokens: 250, cachedInputTokens: 100, outputTokens: 15 });
    expect(sent()).not.toHaveProperty("usage");
  });
  it("asks OpenRouter for the cost and keeps it", async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ ...await reply("Done").json(), usage: { prompt_tokens: 10, completion_tokens: 2, cost: 0.003 } }) });
    const onUsage = vi.fn();
    await executeCompatibleAgent({ ...input({ onUsage }), provider: { kind: "openrouter" as const, apiKeyEnv: "" } });
    expect(sent().usage).toEqual({ include: true });
    expect(onUsage).toHaveBeenCalledWith(expect.objectContaining({ costUsd: 0.003 }));
  });
  it("reports the usage of a run that failed after some replies", async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ ...await reply("cut", undefined, "length").json(), usage: { prompt_tokens: 7, completion_tokens: 3 } }) });
    const onUsage = vi.fn();
    await expect(executeCompatibleAgent(input({ onUsage }))).rejects.toSatisfy(isRunFailure);
    expect(onUsage).toHaveBeenCalledWith({ inputTokens: 7, cachedInputTokens: 0, outputTokens: 3 });
  });
  it("does not return partial or malformed completions as successful", async () => {
    fetchMock.mockResolvedValueOnce(reply("truncated", undefined, "length")).mockResolvedValueOnce({ ok: true, json: async () => ({}) });
    await expect(executeCompatibleAgent(input())).rejects.toSatisfy(isRunFailure);
    await expect(executeCompatibleAgent(input())).rejects.toSatisfy((error) => !isRunFailure(error));
  });
  it("fails only the run when the model hits the turn limit", async () => {
    fetchMock.mockResolvedValue(reply(null, [tool("list_files", { path: "." })]));
    await expect(executeCompatibleAgent(input())).rejects.toSatisfy(isRunFailure);
    expect(fetchMock).toHaveBeenCalledTimes(100);
  });
  it("fails only the run when the conversation outgrows the context window", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 400, headers: new Headers(), json: async () => ({ error: { code: "context_length_exceeded" } }) });
    await expect(executeCompatibleAgent(input())).rejects.toSatisfy(isRunFailure);
  });
  it("retries rate limits and server errors, honoring Retry-After", async () => {
    const busy = (status: number) => ({ ok: false, status, headers: new Headers({ "retry-after": "0" }) });
    fetchMock.mockResolvedValueOnce(busy(429)).mockResolvedValueOnce(busy(503)).mockResolvedValueOnce(reply("Done"));
    expect(await executeCompatibleAgent(input())).toMatchObject({ status: "finished", finalText: "Done" });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
  it("gives up after three retries and keeps the error fatal", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 502, headers: new Headers({ "retry-after": "0" }) });
    await expect(executeCompatibleAgent(input())).rejects.toSatisfy((error) => !isRunFailure(error));
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
  it("does not expose HTTP error bodies or retry authentication errors", async () => {
    const body = vi.fn();
    fetchMock.mockResolvedValue({ ok: false, status: 401, headers: new Headers(), text: body, json: body });
    await expect(executeCompatibleAgent(input())).rejects.toSatisfy((error) => !isRunFailure(error));
    expect(body).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("cancels before a request and while a request is pending", async () => {
    const controller = new AbortController();
    controller.abort();
    expect(await executeCompatibleAgent(input({ signal: controller.signal }))).toMatchObject({ status: "cancelled" });
    expect(fetchMock).not.toHaveBeenCalled();
    fetchMock.mockImplementation(async (_url, options) => new Promise((_resolve, reject) => {
      options.signal.addEventListener("abort", () => reject(options.signal.reason));
    }));
    expect(await executeCompatibleAgent(input({ timeoutMs: 10 }))).toMatchObject({ status: "cancelled" });
  });
});
