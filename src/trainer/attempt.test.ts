import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ActivityUpdate } from "../shared/run-log";
import { LocalizedError } from "../shared/localized-error";
import { isAbortError } from "./abort";
import { RunFailure } from "./run-failure";
import { performAttempt, placeSkill, type AgentTrace, type AttemptRequest } from "./attempt";

const roots: string[] = [];
afterEach(async () => { await Promise.all(roots.splice(0).map((root) => fs.rm(root, { recursive: true, force: true }))); });
async function directory() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "skill-placement-"));
  roots.push(root);
  return root;
}
const files = [{ path: "SKILL.md", text: "---\nname: helper\n---\nRun the new script.\n" }];

describe("placing the current skill bundle", () => {
  it("removes obsolete copied companions from both the original location and Cursor mirror", async () => {
    const dest = await directory();
    for (const relative of ["skills/helper", ".cursor/skills/helper"]) {
      await fs.mkdir(path.join(dest, relative), { recursive: true });
      await fs.writeFile(path.join(dest, relative, "obsolete.md"), "old version");
    }
    await placeSkill(dest, files, "/project", "/project/skills/helper");
    for (const relative of ["skills/helper", ".cursor/skills/helper"]) {
      await expect(fs.stat(path.join(dest, relative, "obsolete.md"))).rejects.toMatchObject({ code: "ENOENT" });
      expect(await fs.readFile(path.join(dest, relative, "SKILL.md"), "utf8")).toBe(files[0].text);
    }
  });

  it("refuses copied symlink paths before removing anything outside the run", async () => {
    const dest = await directory();
    const outside = await directory();
    await fs.mkdir(path.join(outside, "skills/helper"), { recursive: true });
    await fs.writeFile(path.join(outside, "skills/helper/keep.md"), "keep");
    await fs.symlink(outside, path.join(dest, ".cursor"));
    await expect(placeSkill(dest, files, "/project", "/external-skill")).rejects.toThrow(/symbolic links/);
    expect(await fs.readFile(path.join(outside, "skills/helper/keep.md"), "utf8")).toBe("keep");
  });
});

describe("performAttempt", () => {
  it("copies nothing once the session is already cancelled", async () => {
    const root = await directory();
    const controller = new AbortController();
    controller.abort();
    await expect(performAttempt(await attempt(root, { signal: controller.signal }))).rejects.toSatisfy(isAbortError);
    await expect(fs.stat(path.join(root, "run"))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("discards the copy and throws when the user cancels during the run", async () => {
    const root = await directory();
    const controller = new AbortController();
    const run = attempt(root, {
      signal: controller.signal,
      execute: async () => {
        controller.abort();
        return trace("cancelled");
      },
    });
    await expect(performAttempt(await run)).rejects.toSatisfy(isAbortError);
    await expect(fs.stat(path.join(root, "run", "workspace"))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("scores a timed-out run as a failure and keeps its copy", async () => {
    const root = await directory();
    const run = await performAttempt(await attempt(root, {
      attemptTimeoutMs: 5,
      execute: (input) => new Promise((resolve) => {
        if (input.signal.aborted) resolve(trace("cancelled"));
        input.signal.addEventListener("abort", () => resolve(trace("cancelled")), { once: true });
      }),
    }));
    expect(run.score).toMatchObject({ hard: 0, status: "error", verifyExitCode: null });
    expect(run.error).toMatch(/time limit/);
    expect(run.keptWorkspace).toBe(path.join(root, "run", "workspace"));
  });

  it("removes the whole run folder, including the agent store, after a passing run", async () => {
    const root = await directory();
    const runDir = path.join(root, "run");
    await performAttempt(await attempt(root, {
      verifyCommand: "exit 0",
      execute: async () => {
        await fs.mkdir(path.join(runDir, "agent-store"), { recursive: true });
        await fs.writeFile(path.join(runDir, "agent-store", "run.jsonl"), "{}\n");
        return trace("finished");
      },
    }));
    await expect(fs.stat(runDir)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("hands the usage callback to the runner", async () => {
    const root = await directory();
    const onUsage = vi.fn();
    const tokens = { inputTokens: 3, cachedInputTokens: 0, outputTokens: 1 };
    await performAttempt(await attempt(root, {
      onUsage,
      execute: async (input) => {
        input.onUsage?.(tokens);
        return trace("finished");
      },
    }));
    expect(onUsage).toHaveBeenCalledWith(tokens);
  });

  it("keeps the agent store of a failed run for debugging", async () => {
    const root = await directory();
    const store = path.join(root, "run", "agent-store");
    await performAttempt(await attempt(root, {
      execute: async () => {
        await fs.mkdir(store, { recursive: true });
        return trace("finished");
      },
    }));
    expect((await fs.stat(store)).isDirectory()).toBe(true);
  });

  it("records a per-run model limit as a failed run instead of ending the session", async () => {
    const root = await directory();
    const run = await performAttempt(await attempt(root, {
      verifyCommand: "exit 0",
      execute: async () => { throw new RunFailure("provider.toolLimit"); },
    }));
    expect(run.score).toMatchObject({ hard: 0, status: "error", verifyExitCode: null });
    expect(run.error).toMatch(/100 model/);
    expect(run.keptWorkspace).not.toBeNull();
  });

  it("still ends the session on configuration errors", async () => {
    const root = await directory();
    const run = attempt(root, { execute: async () => { throw new LocalizedError("provider.httpError", { status: 401 }); } });
    await expect(performAttempt(await run)).rejects.toThrow(/HTTP 401/);
  });

  it("restores tampered project tests before grading and tells the optimizer", async () => {
    const root = await directory();
    const notes: string[] = [];
    const run = await performAttempt(await attempt(root, {
      verifyCommand: "sh tests/check.sh",
      onActivity: (update: ActivityUpdate) => { if (update.op === "note") notes.push(update.text); },
      execute: async (input) => {
        await fs.writeFile(path.join(input.cwd, "tests", "check.sh"), "exit 0\n");
        return trace("finished");
      },
    }));
    expect(run.score.hard).toBe(0);
    expect(run.summary).toContain("tests/check.sh");
    expect(notes.some((note) => note.includes("tests/check.sh"))).toBe(true);
  });
});

async function attempt(root: string, overrides: Partial<AttemptRequest>): Promise<AttemptRequest> {
  const workspacePath = path.join(root, "project");
  await fs.mkdir(path.join(workspacePath, "tests"), { recursive: true });
  await fs.writeFile(path.join(workspacePath, "tests", "check.sh"), "exit 1\n");
  return {
    runId: "run", phase: "gate", ground: "repo", workspacePath, runDir: path.join(root, "run"),
    skill: files[0].text, files, skillRoot: "/external-skill", skillPath: "/external-skill",
    taskPrompt: "Fix the parser.", model: "test", verifyCommand: "exit 1", verifyTimeoutMs: 5000, attemptTimeoutMs: 5000,
    signal: new AbortController().signal,
    execute: async () => trace("finished"),
    ...overrides,
  };
}

function trace(status: AgentTrace["status"]): AgentTrace {
  return { status, finalText: "", toolCalls: 1, transcript: "", durationMs: 1 };
}
