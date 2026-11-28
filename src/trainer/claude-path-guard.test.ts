import type { HookInput } from "@anthropic-ai/claude-agent-sdk";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { workspaceGuard } from "./claude-path-guard";

let root: string;
beforeEach(async () => { root = await fs.mkdtemp(path.join(os.tmpdir(), "claude-guard-")); });
afterEach(async () => { await fs.rm(root, { recursive: true, force: true }); });

async function decide(toolName: string, toolInput: Record<string, unknown>) {
  const [matcher] = workspaceGuard(root);
  const input = { hook_event_name: "PreToolUse", tool_name: toolName, tool_input: toolInput, tool_use_id: "t", session_id: "s", transcript_path: "", cwd: root } as unknown as HookInput;
  const output = await matcher.hooks[0](input, "t", { signal: new AbortController().signal }) as { hookSpecificOutput?: { permissionDecision?: string; permissionDecisionReason?: string } };
  return output.hookSpecificOutput?.permissionDecision ?? "allow";
}

describe("workspaceGuard", () => {
  it("allows file tools on relative and absolute paths inside the run copy", async () => {
    expect(await decide("Write", { file_path: path.join(root, "src", "a.ts"), content: "x" })).toBe("allow");
    expect(await decide("Write", { file_path: path.join(await fs.realpath(root), "b.ts"), content: "x" })).toBe("allow");
    expect(await decide("Read", { file_path: "src/a.ts" })).toBe("allow");
    expect(await decide("Grep", { pattern: "TODO|../", path: "src" })).toBe("allow");
    expect(await decide("Glob", { pattern: "**/*.ts" })).toBe("allow");
    expect(await decide("Bash", { command: "cat /etc/hosts" })).toBe("allow");
  });

  it("denies paths outside the copy, through symlinks or into git metadata", async () => {
    await fs.symlink(os.tmpdir(), path.join(root, "link"));
    expect(await decide("Read", { file_path: "/etc/passwd" })).toBe("deny");
    expect(await decide("Edit", { file_path: path.join(root, "..", "elsewhere.ts") })).toBe("deny");
    expect(await decide("Write", { file_path: "link/x.ts", content: "x" })).toBe("deny");
    expect(await decide("Write", { file_path: ".git/config", content: "x" })).toBe("deny");
    expect(await decide("Grep", { pattern: "x", path: "/Users" })).toBe("deny");
    expect(await decide("Glob", { pattern: "/etc/**" })).toBe("deny");
  });
});
