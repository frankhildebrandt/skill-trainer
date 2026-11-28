import type { Translate } from "@shared/i18n";
import type { AuthStatus, StepRecord, Trajectory } from "@shared/types";
import type { LiveRun } from "./live-run";
import type { ViewPhase } from "./session-view";

/** Short name of an agent for its tab: its localized label, title or ID. */
export function tabLabel(run: LiveRun, t: Translate): string {
  return run.label ? t(run.label.key, run.label.values) : run.title ?? run.runId;
}

/** Full name of an agent for the history and the agent header. */
export function agentLabel(run: LiveRun, t: Translate): string {
  if (run.label) return t(run.label.key, run.label.values);
  if (run.title) return run.title;
  const where = t(run.ground === "empty" ? "app.emptyRepo" : "app.project");
  return `${run.runId} · ${phaseName(run.phase, t)} · ${where}`;
}

/** CSS tone of an agent's state: live, good, bad or neutral. */
export function stateTone(run: LiveRun): string {
  if (!run.trajectory) return run.settled ? "" : "live";
  if (run.trajectory.score.status === "cancelled") return "";
  return run.trajectory.score.hard >= 1 ? "good" : "bad";
}

/** State line of an agent: its score once graded, else finished or running. */
export function runState(run: LiveRun, t: Translate): string {
  if (run.trajectory) return scoreLabel(run.trajectory, t);
  if (run.settled) return t("app.finished");
  return t("app.running");
}

/** Name of an attempt phase. */
export function phaseName(phase: Trajectory["phase"], t: Translate): string {
  if (phase === "baseline") return t("app.baseline");
  if (phase === "train") return t("app.training");
  if (phase === "gate") return t("app.gate");
  if (phase === "final") return t("app.final");
  return t("app.slow");
}

const PHASE_KEYS = {
  ready: "app.ready",
  starting: "app.starting",
  create: "app.createSkill",
  pretrain: "app.pretrain",
  checks: "app.testScript",
  preflight: "app.preflight",
  baseline: "app.baseline",
  slow: "app.slow",
  final: "app.final",
} as const;

const STEP_PHASE_KEYS = { train: "app.trainingNumber", optimize: "app.optimizerNumber", gate: "app.gateNumber" } as const;

/** What the session is doing, for the start button and the tab status; numbered phases keep their step. */
export function phaseLabel(phase: ViewPhase, t: Translate): string {
  if (Object.hasOwn(PHASE_KEYS, phase)) return t(PHASE_KEYS[phase as keyof typeof PHASE_KEYS]);
  const [kind, n] = phase.split(":");
  if (kind && Object.hasOwn(STEP_PHASE_KEYS, kind)) return t(STEP_PHASE_KEYS[kind as keyof typeof STEP_PHASE_KEYS], { n: n ?? "" });
  return phase;
}

/** Title of a finding card. */
export function stepTitle(step: StepRecord, t: Translate): string {
  if (step.kind === "baseline") return t("app.baseline");
  if (step.kind === "slow") return t("app.slow");
  return t("app.step", { n: step.index });
}

/** Result of a graded attempt: cancelled, green with its tool count, or red with its exit code. */
export function scoreLabel(run: Trajectory, t: Translate): string {
  if (run.score.status === "cancelled") return t("app.cancelled");
  if (run.score.hard >= 1) return t("app.greenTools", { count: run.score.toolCalls });
  return t("app.redExit", { code: run.score.verifyExitCode ?? "—" });
}

/** Account state for the auth pill; "…" while it is loading. */
export function authLabel(auth: AuthStatus | null, t: Translate): string {
  if (!auth) return "…";
  if (auth.message && auth.state !== "logged-in") return auth.message;
  if (auth.state === "logged-in" && auth.via === "env") return t("app.apiKey");
  if (auth.state === "logged-in") return auth.email ?? t("app.signedIn");
  if (auth.state === "error") return t("app.error");
  return t("app.signedOut");
}

const OP_KEYS = { write: "app.write", replace: "app.replace", delete: "app.delete", append: "app.append", insert_after: "app.insert" } as const;

/** Name of an edit or file operation; unknown operations stay as they are. */
export function opLabel(op: string, t: Translate): string {
  return Object.hasOwn(OP_KEYS, op) ? t(OP_KEYS[op as keyof typeof OP_KEYS]) : op;
}

/** Skill name with its file count. */
export function skillLabel(preview: { name: string; fileCount: number }, t: Translate): string {
  return `${preview.name} · ${t(preview.fileCount === 1 ? "app.oneFile" : "app.files", { count: preview.fileCount })}`;
}
