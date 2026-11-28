import type { SDKAssistantMessageError, SDKResultMessage } from "@anthropic-ai/claude-agent-sdk";
import { LocalizedError } from "../shared/localized-error";
import { RunFailure } from "./run-failure";

const KEY_ERRORS = new Set<SDKAssistantMessageError>(["authentication_failed", "billing_error", "account_on_hold", "oauth_org_not_allowed", "verification_required"]);
const KEY_STATUSES = new Set([401, 403]);

/**
 * Turns the session's result into the final answer. Per-run limits (turns, structured output
 * retries, a missing result) fail only the run; a rejected key, an unknown model and execution
 * errors stop the training session.
 */
export function settleResult(result: SDKResultMessage | undefined, apiError: SDKAssistantMessageError | undefined, model: string): string {
  if (apiError && KEY_ERRORS.has(apiError)) throw new LocalizedError("anthropic.keyRejected");
  if (apiError === "model_not_found") throw new LocalizedError("anthropic.unknownModel", { model });
  if (!result) throw new RunFailure("provider.incomplete");
  switch (result.subtype) {
    case "success":
      return successText(result);
    case "error_during_execution":
      throw new LocalizedError("anthropic.failed", { reason: result.errors.join("; ") || result.subtype });
    case "error_max_turns":
      throw new RunFailure("provider.toolLimit");
    default:
      throw new RunFailure("provider.incomplete");
  }
}

/** The answer of a success result; one that carries an API error throws it. */
function successText(result: Extract<SDKResultMessage, { subtype: "success" }>): string {
  if (!result.is_error) return result.result;
  if (KEY_STATUSES.has(result.api_error_status ?? 0)) throw new LocalizedError("anthropic.keyRejected");
  throw new LocalizedError("anthropic.failed", { reason: result.result });
}
