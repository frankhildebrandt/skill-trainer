import fs from "node:fs/promises";
import path from "node:path";
import { LocalizedError } from "../../shared/localized-error";
import { STATE_FILE } from "../../shared/manifest/paths";
import { describeIssues } from "../../shared/manifest/schema";
import { emptyState, type ProjectState, type ScenarioRecord } from "../../shared/manifest/state";
import { stateSchema } from "../../shared/manifest/state-schema";
import { writeProjectFile } from "./project-file";

/** Absolute path of a project's training state, whether or not it exists. */
export function statePath(workspace: string): string {
  return path.join(workspace, ...STATE_FILE.split("/"));
}

/** Reads `.skill-trainer/state.json`. A missing file is an empty state; an invalid one throws. */
export async function readState(workspace: string): Promise<ProjectState> {
  let text: string;
  try {
    text = await fs.readFile(statePath(workspace), "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return emptyState();
    throw error;
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (error) {
    throw new LocalizedError("project.stateInvalid", { reason: (error as Error).message });
  }
  const result = stateSchema.safeParse(raw);
  if (!result.success) throw new LocalizedError("project.stateInvalid", { reason: describeIssues(result.error) });
  return result.data;
}

/** Stores the record of one scenario and returns the state file's path. Other records are kept. */
export async function recordScenario(workspace: string, skillKey: string, scenarioId: string, record: ScenarioRecord): Promise<string> {
  const state = await readState(workspace);
  const skills = { ...state.skills, [skillKey]: { ...state.skills[skillKey], [scenarioId]: record } };
  await writeProjectFile(workspace, STATE_FILE, `${JSON.stringify({ ...state, skills: sorted(skills, sorted) }, null, 2)}\n`);
  return statePath(workspace);
}

/** An object with its keys in order, so the file diffs line by line. */
function sorted<T>(record: Record<string, T>, each: (value: T) => T = (value) => value): Record<string, T> {
  return Object.fromEntries(Object.keys(record).sort().map((key) => [key, each(record[key] as T)]));
}
