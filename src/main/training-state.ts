import { localizedMessage } from "../shared/localized-error";
import { recordTraining, type TrainingOutcome } from "../trainer/manifest/record";
import { t } from "./locale";

/**
 * Records a session in the project's training state. Returns a note for the user in the app
 * language: where the state was saved, or why saving failed. Null when the session does not
 * belong to a manifest scenario, so nothing was recorded.
 */
export async function noteTrainingState(outcome: Omit<TrainingOutcome, "now">): Promise<string | null> {
  try {
    const file = await recordTraining({ ...outcome, now: new Date() });
    return file ? t("project.stateRecorded", { path: file }) : null;
  } catch (error) {
    return t("project.stateFailed", { reason: localizedMessage(error, t) });
  }
}
