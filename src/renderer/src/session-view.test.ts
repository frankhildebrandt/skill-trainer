import { describe, expect, it } from "vitest";
import type { SessionSummary, StepRecord, TrainerEvent, Trajectory } from "@shared/types";
import { INITIAL_SESSION_VIEW, sessionView, viewUsage, type SessionView, type SessionViewAction } from "./session-view";

const score = { gate: 0, hard: 0, soft: 0, runs: 0, passes: 0, toolCalls: 0 };

function apply(actions: SessionViewAction[], from: SessionView = INITIAL_SESSION_VIEW): SessionView {
  return actions.reduce(sessionView, from);
}

function event(value: TrainerEvent, at = 1000): SessionViewAction {
  return { type: "event", event: value, at };
}

function trajectory(runId: string, hard = 1): Trajectory {
  return {
    runId, phase: "train", ground: "repo", taskPrompt: "Task", summary: "", diffStat: "", keptWorkspace: null,
    score: { hard, soft: 0, gate: hard, verifyExitCode: hard ? 0 : 1, verifyOutput: "", toolCalls: 2, durationMs: 5, status: "finished" },
  };
}

function step(index: number, kind: StepRecord["kind"] = "step"): StepRecord {
  return { index, kind, reasoning: "", applied: [], skipped: [], selectionBefore: score, selectionAfter: null, accepted: false, skill: "" };
}

describe("session usage", () => {
  const tokens = (inputTokens: number, costUsd?: number) => ({ inputTokens, cachedInputTokens: 0, outputTokens: 1, ...(costUsd === undefined ? {} : { costUsd }) });

  it("adds every report to its agent and remembers the role", () => {
    const view = apply([
      event({ type: "run_started", run: { runId: "train-1", phase: "train", ground: "repo", taskPrompt: "Task" } }),
      event({ type: "run_opened", runId: "optimizer-2", title: "Optimizer" }),
      event({ type: "run_usage", runId: "optimizer-2", role: "optimizer", usage: tokens(10, 0.1) }),
      event({ type: "run_usage", runId: "optimizer-2", role: "optimizer", usage: tokens(5, 0.2) }),
      event({ type: "run_usage", runId: "train-1", role: "target", usage: tokens(7) }),
    ]);
    expect(view.runs.find((run) => run.runId === "optimizer-2")).toMatchObject({ role: "optimizer", usage: { inputTokens: 15, outputTokens: 2, costUsd: expect.closeTo(0.3) } });
    expect(viewUsage(view.runs)).toEqual([
      { runId: "train-1", role: "target", usage: tokens(7) },
      { runId: "optimizer-2", role: "optimizer", usage: expect.objectContaining({ inputTokens: 15 }) },
    ]);
  });

  it("ignores usage of an unknown agent", () => {
    const view = apply([event({ type: "run_usage", runId: "ghost", role: "target", usage: tokens(1) })]);
    expect(view.runs).toEqual([]);
  });
});

describe("session view reducer", () => {
  it("starts ready and empty", () => {
    expect(INITIAL_SESSION_VIEW).toEqual({ phase: "ready", runs: [], steps: [], summary: null, feed: [], feedCount: 0, seenAgents: [] });
  });

  it("adds log and error lines to the feed with increasing ids", () => {
    const view = apply([event({ type: "log", message: "One" }), { type: "note", text: "Two" }, event({ type: "error", message: "Three" })]);
    expect(view.feed).toEqual([
      { id: 1, type: "note", text: "One" },
      { id: 2, type: "note", text: "Two" },
      { id: 3, type: "note", text: "Three" },
    ]);
  });

  it("follows phase events", () => {
    expect(apply([event({ type: "phase", phase: "train:2" })]).phase).toBe("train:2");
  });

  it("starts an attempt once in the feed and attaches its trajectory when it finishes", () => {
    const run = { runId: "train-1", phase: "train" as const, ground: "repo" as const, taskPrompt: "Fix it" };
    const view = apply([
      event({ type: "run_started", run }, 500),
      event({ type: "run_activity", runId: "train-1", update: { op: "append", kind: "text", text: "Hi" } }),
      event({ type: "run_finished", run: trajectory("train-1") }),
    ]);
    expect(view.runs).toHaveLength(1);
    expect(view.runs[0]).toMatchObject({ runId: "train-1", taskPrompt: "Fix it", startedAt: 500, blocks: [{ kind: "text", text: "Hi" }], trajectory: { runId: "train-1" } });
    expect(view.feed).toEqual([{ id: 1, type: "agent", runId: "train-1" }]);
    expect(view.seenAgents).toEqual(["train-1"]);
  });

  it("opens a named agent without run_started and settles it with a closing note", () => {
    const label = { key: "backend.optimizer" as const, values: { count: 1 } };
    const view = apply([
      event({ type: "run_opened", runId: "optimizer-1", title: "Optimizer 1", label }, 100),
      event({ type: "run_settled", runId: "optimizer-1", update: { op: "note", text: "Done" } }, 900),
    ]);
    expect(view.runs).toEqual([{
      runId: "optimizer-1", phase: "train", ground: "repo", taskPrompt: "Optimizer 1", title: "Optimizer 1", label,
      blocks: [{ kind: "note", text: "Done" }], startedAt: 100, endedAt: 900, settled: true,
    }]);
    expect(view.feed).toEqual([{ id: 1, type: "agent", runId: "optimizer-1" }]);
  });

  it("creates an unknown agent from its first activity, already ended when it only settles", () => {
    const settled = apply([event({ type: "run_settled", runId: "testskript" }, 300)]);
    expect(settled.runs[0]).toMatchObject({ runId: "testskript", taskPrompt: "testskript", blocks: [], startedAt: 300, endedAt: 300, settled: true });
    const active = apply([event({ type: "run_activity", runId: "x", update: { op: "note", text: "n" } }, 300)]);
    expect(active.runs[0]).toMatchObject({ startedAt: 300, endedAt: undefined, settled: undefined });
  });

  it("keeps the first end time and the title of an agent once set", () => {
    const view = apply([
      event({ type: "run_opened", runId: "a", title: "A", label: { key: "backend.testScript" } }, 1),
      event({ type: "run_settled", runId: "a" }, 5),
      event({ type: "run_settled", runId: "a" }, 9),
      event({ type: "run_activity", runId: "a", update: { op: "note", text: "late" } }, 12),
    ]);
    expect(view.runs[0]).toMatchObject({ title: "A", endedAt: 5, settled: true });
  });

  it("stores steps by index and lists every step except the baseline as a finding", () => {
    const view = apply([event({ type: "step", step: step(0, "baseline") }), event({ type: "step", step: step(1) }), event({ type: "step", step: step(2, "slow") })]);
    expect(view.steps.map((item) => item.index)).toEqual([0, 1, 2]);
    expect(view.feed).toEqual([{ id: 1, type: "finding", index: 1 }, { id: 2, type: "finding", index: 2 }]);
  });

  it("keeps the summary and shows the report when the session is done", () => {
    const summary = { sessionDir: "/s" } as SessionSummary;
    const view = apply([event({ type: "done", summary })]);
    expect(view.summary).toBe(summary);
    expect(view.feed).toEqual([{ id: 1, type: "report" }]);
  });

  it("clears everything and restarts ids when a new session starts", () => {
    const busy = apply([event({ type: "log", message: "old" }), event({ type: "run_opened", runId: "a", title: "A", label: { key: "backend.testScript" } })]);
    const view = apply([{ type: "reset" }, event({ type: "run_opened", runId: "a", title: "A", label: { key: "backend.testScript" } })], busy);
    expect(view.phase).toBe("starting");
    expect(view.feed).toEqual([{ id: 1, type: "agent", runId: "a" }]);
    expect(view.runs).toHaveLength(1);
  });

  it("returns to ready after a failed start", () => {
    expect(apply([{ type: "reset" }, { type: "phase", phase: "ready" }]).phase).toBe("ready");
  });
});
