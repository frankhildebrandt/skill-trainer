/** Scenario IDs as a pattern source: lowercase words and digits joined by `-` or `_`. */
export const SCENARIO_ID_PATTERN = "[a-z0-9]+([-_][a-z0-9]+)*";

/** Scenario IDs key the training state and name a scenario in the manifest. */
export const SCENARIO_ID = new RegExp(`^${SCENARIO_ID_PATTERN}$`);
