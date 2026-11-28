import type { Options } from "@anthropic-ai/claude-agent-sdk";
import type { ExecuteRequest } from "./attempt";
import { claudeFileServer, FILE_SERVER } from "./claude-file-server";
import { workspaceGuard } from "./claude-path-guard";

/** Model turns per session; matches the OpenAI-compatible runner's limit. */
export const MAX_TURNS = 100;

const SHELL_TOOLS = ["Bash", "Read", "Write", "Edit", "Glob", "Grep"];
const READ_TOOLS = ["Read", "Glob", "Grep"];
const WEB_TOOLS = ["WebSearch", "WebFetch"];

/**
 * Bash runs in the OS sandbox: writes stay in the run copy and the temp folder, and Claude cannot
 * retry a command unsandboxed. Where the platform has no sandbox (native Windows, Linux without
 * bubblewrap) commands run unconfined, as with the OpenAI-compatible runner.
 */
const BASH_SANDBOX = { enabled: true, failIfUnavailable: false, autoAllowBashIfSandboxed: true, allowUnsandboxedCommands: false };

interface SessionInput {
  cwd: string;
  model: string;
  env: Record<string, string>;
  abortController: AbortController;
  fs?: ExecuteRequest["fs"];
  readOnly?: boolean;
  noTools?: boolean;
}

/**
 * Agent SDK options for one unattended session in `cwd`. No user, project or local settings,
 * hooks, skills, plugins or MCP servers are loaded, nothing is persisted, web tools are off and
 * a hook keeps file tools inside the copy. The tool set follows the mode: none, read-only,
 * confined MCP file tools for empty-repo runs, or shell and file tools for training runs.
 * Those tools are pre-approved and anything else that would ask is denied, because nobody
 * answers prompts (and the credential scrub rules out bypassing permissions).
 */
export function claudeOptions(input: SessionInput): Options {
  const base: Options = {
    cwd: input.cwd,
    model: input.model,
    env: input.env,
    abortController: input.abortController,
    settingSources: [],
    strictMcpConfig: true,
    persistSession: false,
    skills: [],
    maxTurns: MAX_TURNS,
    permissionMode: "default",
    permissionPrompts: "none",
    disallowedTools: WEB_TOOLS,
    systemPrompt: { type: "preset", preset: "claude_code" },
    hooks: { PreToolUse: workspaceGuard(input.cwd) },
  };
  if (input.noTools) return { ...base, tools: [], allowedTools: [] };
  if (input.fs) {
    return { ...base, tools: [], allowedTools: [`mcp__${FILE_SERVER}__*`], mcpServers: { [FILE_SERVER]: claudeFileServer(input.fs, Boolean(input.readOnly), input.cwd) } };
  }
  if (input.readOnly) return { ...base, tools: READ_TOOLS, allowedTools: READ_TOOLS };
  return { ...base, tools: SHELL_TOOLS, allowedTools: SHELL_TOOLS, sandbox: BASH_SANDBOX };
}
