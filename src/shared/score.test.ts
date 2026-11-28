import { describe, expect, it } from "vitest";
import { estimateRuns, learningRateAt } from "./estimate";
import { aggregate, compareScores, efficiencySoft, gateScore, isImprovement } from "./score";

describe("display score", () => {
  it("shows a pass above any failure", () => {
    expect(gateScore(1, efficiencySoft(40, true))).toBeGreaterThan(gateScore(0, efficiencySoft(0, false)));
  });

  it("shows fewer tool calls higher when both runs pass", () => {
    expect(gateScore(1, efficiencySoft(2, true))).toBeGreaterThan(gateScore(1, efficiencySoft(20, true)));
  });

  it("averages a batch and the tool calls of its passing runs", () => {
    const score = aggregate([run(true, 4), run(true, 8), run(false, 50)]);
    expect(score.passes).toBe(2);
    expect(score.runs).toBe(3);
    expect(score.hard).toBeCloseTo(2 / 3);
    expect(score.toolCalls).toBe(6);
  });
});

describe("lexicographic comparison", () => {
  it("lets one more pass win however many tool calls it costs", () => {
    const thorough = aggregate(passes(10, 60));
    const lean = aggregate([...passes(9, 0), ...fails(1)]);
    expect(thorough.gate).toBeLessThan(lean.gate);
    expect(isImprovement(thorough, lean)).toBe(true);
    expect(isImprovement(lean, thorough)).toBe(false);
  });

  it("breaks equal passes by clearly fewer tool calls", () => {
    const lean = aggregate(passes(3, 5));
    const noisy = aggregate(passes(3, 10));
    expect(compareScores(lean, noisy)).toBeGreaterThan(0);
    expect(compareScores(noisy, lean)).toBeLessThan(0);
  });

  it("treats a marginal tool-call difference as a tie", () => {
    expect(isImprovement(aggregate(passes(3, 9.5)), aggregate(passes(3, 10)))).toBe(false);
  });

  it("rejects ties, including all-failing arms", () => {
    expect(isImprovement(aggregate(passes(2, 4)), aggregate(passes(2, 4)))).toBe(false);
    expect(isImprovement(aggregate(fails(3)), aggregate(fails(3)))).toBe(false);
  });
});

function run(passed: boolean, toolCalls: number) {
  const hard = passed ? 1 : 0;
  const soft = efficiencySoft(toolCalls, passed);
  return { hard, soft, gate: gateScore(hard, soft), toolCalls };
}

function passes(count: number, toolCalls: number) {
  return Array.from({ length: count }, () => run(true, toolCalls));
}

function fails(count: number) {
  return Array.from({ length: count }, () => run(false, 0));
}

describe("schedule", () => {
  it("starts at the full edit budget and ends at one edit", () => {
    expect(learningRateAt(4, 0, 3)).toBe(4);
    expect(learningRateAt(4, 1, 3)).toBe(2);
    expect(learningRateAt(4, 2, 3)).toBe(1);
  });

  it("counts baseline, train, both arms of every paired gate and the final measurement", () => {
    expect(
      estimateRuns({ steps: 2, trainBatch: 2, selectionRepeats: 2, slowUpdate: true }),
    ).toEqual({ attempts: 2 + 4 + 2 * 2 * (2 + 1 + 1), optimizer: 3 });
  });
});
