import { extraLines } from "../extra-lines";
import type { VerifyMode } from "../types";
import type { ManifestScenario } from "./schema";

/** What a scenario asks for and how it is checked: the part of a session the state's scenario digest covers. */
export interface ScenarioFields {
  task: string;
  extraTasks: string[];
  verifyMode: VerifyMode;
  verifyCommand: string;
  gateOnEmptyRepo: boolean;
}

/** The fields of a manifest scenario, in the form a training request carries them. */
export function fieldsOfScenario(scenario: ManifestScenario): ScenarioFields {
  const command = "command" in scenario.verify ? scenario.verify.command.trim() : "";
  return {
    task: scenario.task.trim(),
    extraTasks: extraLines((scenario.extraTasks ?? []).join("\n")),
    verifyMode: "command" in scenario.verify ? "command" : "agent",
    verifyCommand: command,
    gateOnEmptyRepo: scenario.gateOnEmptyRepo ?? false,
  };
}

/** The manifest scenario that asks for exactly these fields under the given ID. */
export function scenarioOfFields(id: string, fields: ScenarioFields): ManifestScenario {
  return {
    id,
    task: fields.task,
    ...(fields.extraTasks.length > 0 ? { extraTasks: fields.extraTasks } : {}),
    verify: fields.verifyMode === "agent" ? { mode: "agent" } : { command: fields.verifyCommand },
    ...(fields.gateOnEmptyRepo ? { gateOnEmptyRepo: true } : {}),
  };
}
