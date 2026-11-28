import { applyRunUpdate, type ActivityUpdate } from "@shared/run-log";
import type { LocalizedLabel, SessionPhase, SessionSummary, StepRecord, TrainerEvent } from "@shared/types";
import { addUsage, type RunUsage } from "@shared/usage";
import type { LiveRun } from "./live-run";

/** What the start button and the tab status show: the renderer's own states plus the session's phases. */
export type ViewPhase = "ready" | "starting" | SessionPhase;

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** One entry of the history pane, in arrival order. */
export type FeedItem =
  | { id: number; type: "note"; text: string }
  | { id: number; type: "agent"; runId: string }
  | { id: number; type: "finding"; index: number }
  | { id: number; type: "report" };

/** Everything a training tab shows about its current session. */
export interface SessionView {
  phase: ViewPhase;
  runs: LiveRun[];
  steps: StepRecord[];
  summary: SessionSummary | null;
  feed: FeedItem[];
  /** Number of feed items ever added since the last reset; the next item gets this plus one as id. */
  feedCount: number;
  /** Agents that already have a history entry. */
  seenAgents: string[];
}

export type SessionViewAction =
  /** A trainer event of this tab, with the time it arrived. */
  | { type: "event"; event: TrainerEvent; at: number }
  /** A message from the renderer itself, such as a failed dialog. */
  | { type: "note"; text: string }
  /** A new session is starting. */
  | { type: "reset" }
  | { type: "phase"; phase: ViewPhase };

export const INITIAL_SESSION_VIEW: SessionView = { phase: "ready", runs: [], steps: [], summary: null, feed: [], feedCount: 0, seenAgents: [] };

/** Pure reducer from trainer events and renderer actions to the session view of one tab. */
export function sessionView(state: SessionView, action: SessionViewAction): SessionView {
  if (action.type === "note") return pushFeed(state, { type: "note", text: action.text });
  if (action.type === "reset") return { ...INITIAL_SESSION_VIEW, phase: "starting" };
  if (action.type === "phase") return { ...state, phase: action.phase };
  return applyEvent(state, action.event, action.at);
}

/** Applies one trainer event to the view. */
function applyEvent(state: SessionView, event: TrainerEvent, at: number): SessionView {
  switch (event.type) {
    case "log":
    case "error":
      return pushFeed(state, { type: "note", text: event.message });
    case "phase":
      return { ...state, phase: event.phase };
    case "run_started": {
      const run: LiveRun = { ...event.run, blocks: [], startedAt: at };
      return rememberAgent({ ...state, runs: [...state.runs, run] }, run.runId);
    }
    case "run_opened":
      return applyAgentActivity(state, { runId: event.runId, title: event.title, label: event.label }, at);
    case "run_activity":
      return applyAgentActivity(state, { runId: event.runId, update: event.update }, at);
    case "run_settled":
      return applyAgentActivity(state, { runId: event.runId, update: event.update, settled: true }, at);
    case "run_finished":
      return { ...state, runs: state.runs.map((run) => (run.runId === event.run.runId ? { ...run, trajectory: event.run } : run)) };
    case "run_usage":
      return { ...state, runs: state.runs.map((run) => (run.runId === event.runId ? { ...run, role: event.role, usage: addUsage(run.usage, event.usage) } : run)) };
    case "step": {
      const steps = state.steps.slice();
      steps[event.step.index] = event.step;
      const next = { ...state, steps };
      return event.step.kind === "baseline" ? next : pushFeed(next, { type: "finding", index: event.step.index });
    }
    case "done":
      return pushFeed({ ...state, summary: event.summary }, { type: "report" });
  }
}

/** The usage of every agent that reported some, in agent order, for live totals. */
export function viewUsage(runs: readonly LiveRun[]): RunUsage[] {
  return runs.flatMap((run) => (run.role && run.usage ? [{ runId: run.runId, role: run.role, usage: run.usage }] : []));
}

interface AgentActivity {
  runId: string;
  title?: string;
  label?: LocalizedLabel;
  update?: ActivityUpdate;
  settled?: boolean;
}

/**
 * Applies an agent event to its run. An agent seen for the first time gets a run of its own;
 * the first closing event fixes its end time.
 */
function applyAgentActivity(state: SessionView, activity: AgentActivity, at: number): SessionView {
  const known = state.runs.some((run) => run.runId === activity.runId);
  const runs = known
    ? state.runs.map((run) => (run.runId === activity.runId ? updatedRun(run, activity, at) : run))
    : [...state.runs, newAgentRun(activity, at)];
  return rememberAgent({ ...state, runs }, activity.runId);
}

/** A run for an agent first seen through an activity event rather than run_started. */
function newAgentRun(activity: AgentActivity, at: number): LiveRun {
  return {
    runId: activity.runId,
    phase: "train",
    ground: "repo",
    taskPrompt: activity.title ?? activity.runId,
    title: activity.title,
    label: activity.label,
    blocks: activity.update ? applyRunUpdate([], activity.update) : [],
    startedAt: at,
    endedAt: activity.settled ? at : undefined,
    settled: activity.settled,
  };
}

/** Merges an activity into a known run; title, label and end time are kept once set. */
function updatedRun(run: LiveRun, activity: AgentActivity, at: number): LiveRun {
  return {
    ...run,
    title: activity.title ?? run.title,
    label: activity.label ?? run.label,
    blocks: activity.update ? applyRunUpdate(run.blocks, activity.update) : run.blocks,
    settled: activity.settled || run.settled,
    endedAt: run.endedAt ?? (activity.settled ? at : undefined),
  };
}

/** Adds a history entry for an agent the first time it appears. */
function rememberAgent(state: SessionView, runId: string): SessionView {
  if (state.seenAgents.includes(runId)) return state;
  return pushFeed({ ...state, seenAgents: [...state.seenAgents, runId] }, { type: "agent", runId });
}

/** Appends a history entry with the next id. */
function pushFeed(state: SessionView, item: DistributiveOmit<FeedItem, "id">): SessionView {
  const id = state.feedCount + 1;
  return { ...state, feed: [...state.feed, { ...item, id }], feedCount: id };
}
