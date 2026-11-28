import { app, ipcMain, shell, type IpcMainInvokeEvent } from "electron";
import { LocalizedError } from "../shared/localized-error";
import type { TrainRequest } from "../shared/types";
import { listManifestSkills } from "../trainer/manifest/discover";
import { providerFor } from "../trainer/providers";
import { isAppUrl } from "./app-origin";
import { chooseFolder, chooseSkill, chooseSkillDestination } from "./dialogs";
import { explain } from "./errors";
import { currentLocale, initLocale, localeReady, t } from "./locale";
import { switchLocale } from "./locale-switch";
import { isOpenable } from "./openable-paths";
import { createProjectManifest, loadProject, saveFormScenario } from "./project";
import { projectFolder } from "./project-folder";
import { listModels, parseProvider, readAuth, signIn } from "./provider-auth";
import { cancelRunPick, chooseRun, pickerCatalog, pickRun } from "./run-picker-window";
import { cancelSession, resetSessions, startSession, writeBackSession } from "./sessions";
import { readSavedSettings, writeSavedSettings } from "./settings-store";
import { deriveFields, readSkillPreview } from "./skills";

export { attachWindow } from "./main-window";

/**
 * Registers every IPC channel of the main window and the run picker. Each handler waits for the
 * saved language, accepts calls only from the app's own renderer and rethrows failures as
 * plain, localized errors. The handlers only parse arguments and delegate.
 */
export function registerBackend(): void {
  resetSessions();
  initLocale(app.getPreferredSystemLanguages());
  const handle: typeof ipcMain.handle = (channel, listener) => {
    ipcMain.handle(channel, async (event, ...args) => {
      await localeReady();
      try {
        assertTrustedSender(event);
        return await listener(event, ...args);
      } catch (error) {
        throw explain(error);
      }
    });
  };
  handle("locale:load", () => currentLocale());
  handle("locale:save", (_event, locale: unknown) => switchLocale(locale));
  handle("auth:status", (_event, provider: unknown) => readAuth(providerFor(parseProvider(provider))));
  handle("auth:login", (_event, provider: unknown) => signIn(providerFor(parseProvider(provider)), (url) => shell.openExternal(url)));
  handle("models:list", (_event, provider: unknown) => listModels(parseProvider(provider)));
  handle("dialog:skill", () => chooseSkill());
  handle("dialog:folder", () => chooseFolder());
  handle("dialog:skill-destination", () => chooseSkillDestination());
  handle("skills:list", async (_event, workspacePath: unknown) => listManifestSkills(await projectFolder(workspacePath)));
  handle("project:load", (_event, workspacePath: unknown) => loadProject(workspacePath));
  handle("project:init", (_event, workspacePath: unknown, form: unknown) => createProjectManifest(workspacePath, form));
  handle("project:scenario", (_event, form: unknown) => saveFormScenario(form));
  handle("settings:load", () => readSavedSettings());
  handle("settings:save", (_event, request: unknown) => writeSavedSettings(request));
  handle("skill:derive", (_event, skillPath: unknown, modelId: unknown, provider: unknown) => deriveFields(skillPath, modelId, parseProvider(provider)));
  handle("skill:read", (_event, skillPath: string) => readSkillPreview(skillPath));
  handle("trainer:start", (_event, request: TrainRequest, sessionId: unknown) => startSession(request, parseSessionId(sessionId)));
  handle("trainer:cancel", (_event, sessionId: unknown) => cancelSession(parseSessionId(sessionId)));
  handle("trainer:writeBack", (_event, sessionId: unknown) => writeBackSession(parseSessionId(sessionId)));
  handle("shell:open", (_event, target: unknown) => openReportedPath(target));
  handle("runs:pick", async (_event, workspacePath: unknown) => pickRun(await projectFolder(workspacePath)));
  handle("runs:catalog", (_event, scope: unknown) => pickerCatalog(scope));
  handle("runs:choose", (event, prompt: unknown) => chooseRun(event.sender, prompt));
  handle("runs:cancel", (event) => cancelRunPick(event.sender));
}

/** Only the app's own renderer may call the backend; other frames (remote pages, foreign files) are refused. */
function assertTrustedSender(event: IpcMainInvokeEvent | null): void {
  if (!isAppUrl(event?.senderFrame?.url)) throw new LocalizedError("backend.untrustedSender");
}

/** Validates a training tab ID from the renderer. */
function parseSessionId(value: unknown): string {
  if (typeof value !== "string") throw new Error(t("backend.chooseTraining"));
  const id = value.trim();
  if (!id || id.length > 80 || /[^\w.-]/.test(id)) throw new Error(t("backend.invalidTrainingId"));
  return id;
}

/** Opens a folder in the file manager, but only one the backend reported itself. */
async function openReportedPath(target: unknown): Promise<void> {
  if (!isOpenable(target)) throw new Error(t("backend.notOpenable"));
  const error = await shell.openPath(target);
  if (error) throw new Error(error);
}
