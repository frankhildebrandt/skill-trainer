import { describe, expect, it, vi } from "vitest";

vi.mock("@anthropic-ai/claude-agent-sdk", () => ({
  createSdkMcpServer: (options: { name: string }) => ({ type: "sdk", name: options.name }),
  tool: (name: string) => ({ name }),
}));

import { claudeOptions, MAX_TURNS } from "./claude-options";
import { rootedFs } from "./rooted-fs";

const common = { cwd: "/runs/1/workspace", model: "claude-opus-5-5", env: { ANTHROPIC_API_KEY: "k" }, abortController: new AbortController() };

describe("claudeOptions", () => {
  it("isolates every session from user and project configuration and keeps no transcript", () => {
    const options = claudeOptions(common);
    expect(options).toMatchObject({
      cwd: common.cwd, model: "claude-opus-5-5", env: common.env, abortController: common.abortController,
      settingSources: [], strictMcpConfig: true, persistSession: false, skills: [], maxTurns: MAX_TURNS,
      permissionMode: "default", permissionPrompts: "none",
      disallowedTools: ["WebSearch", "WebFetch"], systemPrompt: { type: "preset", preset: "claude_code" },
    });
    expect(options.hooks?.PreToolUse).toHaveLength(1);
    expect(options.mcpServers).toBeUndefined();
  });

  it("gives training runs shell and file tools with Bash confined by the sandbox", () => {
    expect(claudeOptions(common)).toMatchObject({
      tools: ["Bash", "Read", "Write", "Edit", "Glob", "Grep"],
      allowedTools: ["Bash", "Read", "Write", "Edit", "Glob", "Grep"],
      sandbox: { enabled: true, autoAllowBashIfSandboxed: true, allowUnsandboxedCommands: false },
    });
  });

  it("gives project inspection only reading tools and plain completions no tools", () => {
    expect(claudeOptions({ ...common, readOnly: true })).toMatchObject({ tools: ["Read", "Glob", "Grep"], allowedTools: ["Read", "Glob", "Grep"] });
    expect(claudeOptions({ ...common, readOnly: true }).sandbox).toBeUndefined();
    expect(claudeOptions({ ...common, noTools: true })).toMatchObject({ tools: [], allowedTools: [] });
  });

  it("replaces every built-in tool with the confined file server in empty-repo runs", () => {
    const options = claudeOptions({ ...common, fs: rootedFs(common.cwd) });
    expect(options).toMatchObject({ tools: [], allowedTools: ["mcp__skill_trainer__*"] });
    expect(options.mcpServers).toEqual({ skill_trainer: { type: "sdk", name: "skill_trainer" } });
    expect(options.sandbox).toBeUndefined();
  });
});
