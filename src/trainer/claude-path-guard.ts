import type { HookCallbackMatcher, HookInput, HookJSONOutput } from "@anthropic-ai/claude-agent-sdk";
import fs from "node:fs/promises";
import path from "node:path";
import { resolveWorkspacePath, UnsafePathError } from "./workspace-path";

const PATH_FIELDS = ["file_path", "path", "notebook_path"];

/**
 * A PreToolUse hook that keeps the built-in file tools inside the run copy. Paths outside it,
 * through a symlink or into `.git` are denied with the reason; shell commands are left to the
 * sandbox. Hooks also apply when permission prompts are bypassed.
 */
export function workspaceGuard(cwd: string): HookCallbackMatcher[] {
  let realRoot: Promise<string> | undefined;
  return [{
    hooks: [async (input: HookInput): Promise<HookJSONOutput> => {
      if (input.hook_event_name !== "PreToolUse") return {};
      const reason = await unsafePath(cwd, await (realRoot ??= fs.realpath(cwd)), candidatePaths(input.tool_name, input.tool_input));
      return reason ? { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason } } : {};
    }],
  }];
}

/** The path arguments of a tool call; an absolute Glob pattern counts as a path. */
function candidatePaths(toolName: string, toolInput: unknown): string[] {
  const record = toolInput && typeof toolInput === "object" ? toolInput as Record<string, unknown> : {};
  const fields = toolName === "Glob" && typeof record.pattern === "string" && path.isAbsolute(record.pattern) ? [...PATH_FIELDS, "pattern"] : PATH_FIELDS;
  return fields.map((field) => record[field]).filter((value): value is string => typeof value === "string");
}

/** The reason the first unsafe path is refused, or null when all stay inside the copy. */
async function unsafePath(cwd: string, realRoot: string, paths: string[]): Promise<string | null> {
  for (const value of paths) {
    const inside = relativeInside(cwd, value) ?? relativeInside(realRoot, value);
    if (inside === null) return "Path outside workspace";
    try {
      await resolveWorkspacePath(realRoot, inside);
    } catch (error) {
      if (error instanceof UnsafePathError) return error.message;
      throw error;
    }
  }
  return null;
}

/** The path relative to the root, or null when it leaves the root. */
function relativeInside(root: string, value: string): string | null {
  const relative = path.relative(root, path.resolve(root, value));
  return relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative) ? null : relative;
}
