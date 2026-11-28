import fs from "node:fs/promises";
import path from "node:path";
import type { TranslationKey } from "../shared/i18n";
import type { LocalizedLabel, ProposalKind } from "../shared/types";
import type { NormalizedTrain } from "../trainer/config";
import type { TrainerDeps } from "../trainer/loop";
import { providerFor } from "../trainer/providers";
import { explain } from "./errors";
import { t } from "./locale";
import type { Emit } from "./session-events";
import { reportUsage } from "./session-usage";

const OPTIMIZER_LABELS: Record<ProposalKind, TranslationKey> = {
  create: "backend.createSkill",
  pretrain: "backend.pretraining",
  slow: "backend.slowOptimizer",
  step: "backend.optimizer",
};

/**
 * The optimizer for one session: every call gets its own numbered agent tab and folder under
 * `optimizer/`, and ends that tab with a note whether it succeeded or failed. Reflection, drafts
 * and slow updates all run on the optimizer's connection and count for the optimizer.
 */
export function sessionProposer(config: NormalizedTrain, sessionDir: string, emit: Emit): TrainerDeps["propose"] {
  const provider = providerFor(config.optimizer.connection);
  let counter = 0;
  return async (input) => {
    const runId = `optimizer-${++counter}`;
    const label = optimizerLabel(input.kind, counter);
    const title = t(label.key, label.values);
    emit({ type: "log", message: t(config.budget.unlimited ? "backend.optimizeUnlimited" : "backend.optimizeConfigured", { title }) });
    emit({ type: "run_opened", runId, title, label });
    const cwd = path.join(sessionDir, "optimizer", runId);
    await fs.mkdir(cwd, { recursive: true });
    try {
      const proposal = await provider.propose({ ...input, translate: t, model: config.optimizer.model, cwd,
        onActivity: (update) => emit({ type: "run_activity", runId, update }), onUsage: reportUsage(emit, runId, "optimizer") });
      emit({ type: "run_settled", runId, update: { op: "note", text: t("backend.proposalReady") } });
      return proposal;
    } catch (err) {
      emit({ type: "run_settled", runId, update: { op: "note", text: explain(err).message } });
      throw err;
    }
  };
}

/** Names the optimizer agent tab; numbered step optimizers use the call counter. */
function optimizerLabel(kind: ProposalKind, count: number): LocalizedLabel {
  return { key: OPTIMIZER_LABELS[kind], values: { count } };
}
