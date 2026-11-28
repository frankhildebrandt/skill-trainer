import { recordUsage, type RunUsage, type TokenUsage, type UsageRole } from "../shared/usage";
import type { Emit } from "./session-events";

/** A session emitter that also keeps the usage its events report. */
export interface UsageRecorder {
  emit: Emit;
  /** The usage per agent so far, in the order the agents first reported. */
  runs: () => RunUsage[];
}

/** Forwards every event and records the `run_usage` events among them. */
export function usageRecorder(emit: Emit): UsageRecorder {
  let runs: RunUsage[] = [];
  return {
    emit: (event) => {
      if (event.type === "run_usage") runs = recordUsage(runs, { runId: event.runId, role: event.role, usage: event.usage });
      emit(event);
    },
    runs: () => runs,
  };
}

/** The `onUsage` callback for one agent: the caller knows which role the agent plays. */
export function reportUsage(emit: Emit, runId: string, role: UsageRole): (usage: TokenUsage) => void {
  return (usage) => emit({ type: "run_usage", runId, role, usage });
}
