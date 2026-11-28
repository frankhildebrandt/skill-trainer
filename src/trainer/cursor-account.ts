import { Cursor } from "@cursor/sdk";
import { CURSOR_DEFAULT_MODEL } from "../shared/provider";
import type { AuthStatus, ModelOption } from "../shared/types";

/**
 * Reads the Cursor sign-in. A CURSOR_API_KEY in the environment counts as signed in even when
 * the status call fails; without one, that failure propagates.
 */
export async function readCursorAuth(): Promise<AuthStatus> {
  const viaEnv = Boolean(process.env.CURSOR_API_KEY?.trim());
  try {
    const status = await Cursor.auth.status();
    if (status.status === "logged-in") {
      return { state: "logged-in", email: status.email ?? null, via: viaEnv ? "env" : "login" };
    }
  } catch (err) {
    if (!viaEnv) throw err;
  }
  if (viaEnv) return { state: "logged-in", email: null, via: "env" };
  return { state: "logged-out", email: null, via: "none" };
}

/** Starts the Cursor browser login under the app's API key name. */
export async function loginCursor(openBrowser: (url: string) => Promise<unknown>): Promise<void> {
  await Cursor.auth.login({
    apiKeyName: "skill-trainer",
    openBrowser: (url) => {
      void openBrowser(url);
    },
  });
}

/** Lists the account's Cursor models and always offers the default model. */
export async function listCursorModels(): Promise<ModelOption[]> {
  const models = await Cursor.models.list();
  const options = models.map((model) => ({ id: model.id, label: model.displayName || model.id }));
  if (!options.some((model) => model.id === CURSOR_DEFAULT_MODEL.id)) options.unshift({ ...CURSOR_DEFAULT_MODEL });
  return options;
}
