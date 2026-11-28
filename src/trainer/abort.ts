import type { TranslationKey } from "../shared/i18n";
import { LocalizedError } from "../shared/localized-error";

/** Creates the one error shape every trainer layer treats as a user cancellation. */
export function abortError(key: TranslationKey = "diagnostics.cancelled"): LocalizedError {
  const error = new LocalizedError(key);
  error.name = "AbortError";
  return error;
}

/** True for cancellations, whichever layer raised them. */
export function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === "AbortError";
}

/** Throws a trainer cancellation when the signal has fired. */
export function throwIfAborted(signal: AbortSignal | undefined): void {
  if (signal?.aborted) throw abortError();
}
