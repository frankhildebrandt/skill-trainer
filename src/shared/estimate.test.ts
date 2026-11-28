import { describe, expect, it } from "vitest";
import { estimateRuns, estimateSession } from "./estimate";

const schedule = { steps: 2, trainBatch: 2, selectionRepeats: 3, slowUpdate: true };

describe("session estimate", () => {
  it("counts fine-tuning runs and optimizer calls for a training session", () => {
    expect(estimateSession({ workflow: "train", trainAfterDraft: false, verifyMode: "command", ...schedule }))
      .toEqual({ ...estimateRuns(schedule), checks: 0, total: estimateRuns(schedule).attempts + estimateRuns(schedule).optimizer });
  });

  it("adds the check author in agent mode and the draft for create and pretrain", () => {
    const runs = estimateRuns(schedule);
    expect(estimateSession({ workflow: "pretrain", trainAfterDraft: true, verifyMode: "agent", ...schedule }))
      .toEqual({ attempts: runs.attempts, checks: 1, optimizer: runs.optimizer + 1, total: runs.attempts + runs.optimizer + 2 });
  });

  it("counts only the draft when a draft is not fine-tuned", () => {
    expect(estimateSession({ workflow: "create", trainAfterDraft: false, verifyMode: "agent", ...schedule }))
      .toEqual({ attempts: 0, checks: 0, optimizer: 1, total: 1 });
  });
});
