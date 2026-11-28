import { CursorAgentError } from "@cursor/sdk";
import { LocalizedError, localizedMessage } from "../shared/localized-error";
import { t } from "./locale";

/**
 * Turns any failure into a plain Error whose message is in the app language, so it survives
 * IPC serialization. Abort and timeout names are kept for the renderer.
 */
export function explain(err: unknown): Error {
  if (isMissingCodex(err)) return new Error(t("codex.notInstalled"));
  if (err instanceof LocalizedError) {
    const error = new Error(localizedMessage(err, t));
    if (err.name === "AbortError" || err.name === "TimeoutError") error.name = err.name;
    return error;
  }
  if (err instanceof CursorAgentError) return new Error(err.message);
  if (err instanceof Error) return err;
  return new Error(String(err));
}

/** True when spawning the Codex CLI failed because it is not installed. */
function isMissingCodex(err: unknown): boolean {
  return (err as NodeJS.ErrnoException | null)?.code === "ENOENT" && /codex/i.test((err as Error).message);
}
