import type { SessionRoles } from "../shared/types";
import type { NormalizedTrain } from "./config";

/**
 * Provider and model of each role a session uses, as its report names them. The target model
 * only counts when the session fine-tunes; a draft alone is written by the optimizer.
 */
export function sessionRoles(config: Pick<NormalizedTrain, "target" | "optimizer" | "trainAfterDraft">): SessionRoles {
  const optimizer = { provider: config.optimizer.connection.name, model: config.optimizer.model };
  if (!config.trainAfterDraft) return { optimizer };
  return { target: { provider: config.target.connection.name, model: config.target.model }, optimizer };
}
