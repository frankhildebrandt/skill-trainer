import type { TranslationKey, TranslationValues } from "../shared/i18n";
import { LocalizedError } from "../shared/localized-error";

/**
 * A failure confined to one agent run, such as a model limit or a per-request
 * timeout. The run is scored as failed and the training session continues.
 */
export class RunFailure extends LocalizedError {
  constructor(key: TranslationKey, values: TranslationValues = {}) {
    super(key, values);
    this.name = "RunFailure";
  }
}

export function isRunFailure(err: unknown): err is RunFailure {
  return err instanceof RunFailure;
}
