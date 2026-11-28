import { describe, expect, it } from "vitest";
import { DEFAULT_BUDGET } from "./budget";
import { DEFAULT_TRAINING } from "./settings";
import { countOverrides, overridesAgainst, parseOverrides, resolveTraining, withOverrides } from "./training-overrides";

describe("resolveTraining", () => {
  it("lays a tab's overrides over the defaults", () => {
    const resolved = resolveTraining(DEFAULT_TRAINING, { steps: 7, runBudget: null });
    expect(resolved).toEqual({ ...DEFAULT_TRAINING, steps: 7, runBudget: null });
  });

  it("ignores override keys that are present but undefined", () => {
    expect(resolveTraining(DEFAULT_TRAINING, { steps: undefined })).toEqual(DEFAULT_TRAINING);
  });
});

describe("overridesAgainst", () => {
  it("keeps only values that differ from the defaults", () => {
    const values = { ...DEFAULT_TRAINING, steps: 5, budget: { ...DEFAULT_BUDGET } };
    expect(overridesAgainst(DEFAULT_TRAINING, values)).toEqual({ steps: 5 });
  });

  it("compares budgets by value and keeps a changed one whole", () => {
    const budget = { ...DEFAULT_BUDGET, maxFileEdits: 9 };
    expect(overridesAgainst(DEFAULT_TRAINING, { ...DEFAULT_TRAINING, budget })).toEqual({ budget });
  });

  it("treats a lifted run budget as a deviation", () => {
    expect(overridesAgainst(DEFAULT_TRAINING, { ...DEFAULT_TRAINING, runBudget: null })).toEqual({ runBudget: null });
  });
});

describe("withOverrides", () => {
  it("adds a deviation and drops one that matches the default again", () => {
    const changed = withOverrides(DEFAULT_TRAINING, {}, { steps: 4 });
    expect(changed).toEqual({ steps: 4 });
    expect(withOverrides(DEFAULT_TRAINING, changed, { steps: DEFAULT_TRAINING.steps })).toEqual({});
  });

  it("keeps other deviations when one field changes", () => {
    expect(withOverrides(DEFAULT_TRAINING, { concurrency: 6 }, { steps: 4 })).toEqual({ concurrency: 6, steps: 4 });
  });
});

describe("countOverrides", () => {
  it("counts the fields that deviate", () => {
    expect(countOverrides({})).toBe(0);
    expect(countOverrides({ steps: 4, runBudget: null })).toBe(2);
    expect(countOverrides({ steps: undefined })).toBe(0);
  });
});

describe("parseOverrides", () => {
  it("keeps valid values of known fields only", () => {
    const parsed = parseOverrides({ steps: 4, concurrency: "many", slowUpdate: false, runBudget: null, task: "x", learningRate: Number.NaN });
    expect(parsed).toEqual({ steps: 4, slowUpdate: false, runBudget: null });
  });

  it("restores a saved budget with the default edit limits filled in", () => {
    expect(parseOverrides({ budget: { unlimited: true } })).toEqual({ budget: { ...DEFAULT_BUDGET, unlimited: true } });
  });

  it("reads anything that is no object as no overrides", () => {
    expect(parseOverrides(undefined)).toEqual({});
    expect(parseOverrides([1, 2])).toEqual({});
  });
});
