import { restoreBudget } from "./budget";
import type { TrainingDefaults, TrainingOverrides } from "./form-state";
import { asRecord, finiteNumber, isRecord } from "./json-values";

type TrainingKey = keyof TrainingDefaults;

/** Reads one saved override value; undefined drops an invalid one. */
type ValueParser = (value: unknown) => TrainingDefaults[TrainingKey] | undefined;

const count: ValueParser = (value) => finiteNumber(value);

const PARSERS: { [K in TrainingKey]: ValueParser } = {
  budget: (value) => restoreBudget(value),
  runBudget: (value) => (value === null ? null : finiteNumber(value)),
  steps: count,
  trainBatch: count,
  selectionRepeats: count,
  concurrency: count,
  learningRate: count,
  slowUpdate: (value) => (typeof value === "boolean" ? value : undefined),
  attemptTimeoutMin: count,
  verifyTimeoutSec: count,
};

const TRAINING_KEYS = Object.keys(PARSERS) as TrainingKey[];

/** The training values a tab uses: the defaults with the tab's own deviations laid over them. */
export function resolveTraining(defaults: TrainingDefaults, overrides: TrainingOverrides): TrainingDefaults {
  const resolved = { ...defaults };
  for (const key of TRAINING_KEYS) {
    if (overrides[key] !== undefined) Object.assign(resolved, { [key]: overrides[key] });
  }
  return resolved;
}

/** The values that differ from the defaults, i.e. the overrides a tab needs to end up at `values`. */
export function overridesAgainst(defaults: TrainingDefaults, values: TrainingDefaults): TrainingOverrides {
  const overrides: TrainingOverrides = {};
  for (const key of TRAINING_KEYS) {
    if (!sameValue(values[key], defaults[key])) Object.assign(overrides, { [key]: values[key] });
  }
  return overrides;
}

/** The overrides after changing some training values; a value equal to its default is no deviation. */
export function withOverrides(defaults: TrainingDefaults, overrides: TrainingOverrides, patch: Partial<TrainingDefaults>): TrainingOverrides {
  return overridesAgainst(defaults, { ...resolveTraining(defaults, overrides), ...patch });
}

/** How many training values a tab sets itself. */
export function countOverrides(overrides: TrainingOverrides): number {
  return TRAINING_KEYS.filter((key) => overrides[key] !== undefined).length;
}

/** Restores saved overrides: valid values of known training fields, nothing else. */
export function parseOverrides(raw: unknown): TrainingOverrides {
  const record = asRecord(raw);
  const overrides: TrainingOverrides = {};
  for (const key of TRAINING_KEYS) {
    const value = key in record ? PARSERS[key](record[key]) : undefined;
    if (value !== undefined) Object.assign(overrides, { [key]: value });
  }
  return overrides;
}

/** Equality of training values; budgets are compared field by field. */
function sameValue(left: unknown, right: unknown): boolean {
  if (!isRecord(left) || !isRecord(right)) return left === right;
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
  return [...keys].every((key) => left[key] === right[key]);
}
