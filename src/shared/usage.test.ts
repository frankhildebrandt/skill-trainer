import { describe, expect, it } from "vitest";
import { addUsage, recordUsage, totalTokens, usageTotals, type RunUsage, type TokenUsage } from "./usage";

const usage = (inputTokens: number, outputTokens: number, costUsd?: number, cachedInputTokens = 0): TokenUsage => ({
  inputTokens, cachedInputTokens, outputTokens, ...(costUsd === undefined ? {} : { costUsd }),
});

describe("addUsage", () => {
  it("adds token counts and costs", () => {
    expect(addUsage(usage(10, 2, 0.5, 4), usage(5, 1, 0.25, 1))).toEqual(usage(15, 3, 0.75, 5));
  });

  it("drops the cost when one side did not report any", () => {
    expect(addUsage(usage(10, 2, 0.5), usage(5, 1))).toEqual(usage(15, 3));
  });

  it("starts from nothing", () => {
    expect(addUsage(undefined, usage(1, 1, 0.1))).toEqual(usage(1, 1, 0.1));
  });
});

describe("recordUsage", () => {
  it("merges repeated reports of the same run", () => {
    const runs = recordUsage(recordUsage([], { runId: "optimizer-1", role: "optimizer", usage: usage(10, 2) }), { runId: "optimizer-1", role: "optimizer", usage: usage(5, 1) });
    expect(runs).toEqual([{ runId: "optimizer-1", role: "optimizer", usage: usage(15, 3) }]);
  });

  it("keeps runs apart in arrival order", () => {
    const runs = recordUsage([{ runId: "train-1", role: "target", usage: usage(1, 1) }], { runId: "optimizer-1", role: "optimizer", usage: usage(2, 2) });
    expect(runs.map((run) => run.runId)).toEqual(["train-1", "optimizer-1"]);
  });
});

describe("usageTotals", () => {
  const runs: RunUsage[] = [
    { runId: "train-1", role: "target", usage: usage(100, 10, 1) },
    { runId: "gate-2", role: "target", usage: usage(50, 5, 0.5) },
    { runId: "optimizer-1", role: "optimizer", usage: usage(20, 2) },
  ];

  it("sums each role and the whole session", () => {
    expect(usageTotals(runs)).toEqual({ target: usage(150, 15, 1.5), optimizer: usage(20, 2), total: usage(170, 17) });
  });

  it("has no totals without usage", () => {
    expect(usageTotals([])).toEqual({});
  });
});

describe("totalTokens", () => {
  it("counts input and output", () => {
    expect(totalTokens(usage(100, 7, undefined, 80))).toBe(107);
  });
});
