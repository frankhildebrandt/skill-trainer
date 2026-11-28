import type { SDKMessage } from "@anthropic-ai/claude-agent-sdk";
import { LocalizedError } from "../shared/localized-error";

const API_KEY_SOURCE = "ANTHROPIC_API_KEY";
const MODEL_OUTPUT = new Set<SDKMessage["type"]>(["assistant", "user", "stream_event"]);

/**
 * Enforces API-key-only authentication on a Claude session stream. The init message's
 * `apiKeySource` must name the ANTHROPIC_API_KEY variable; any other source (a claude.ai login,
 * a stored Console key, a helper) or model output before init stops the run with an error.
 */
export function apiKeyGuard(): { check(message: SDKMessage): void } {
  let verified = false;
  return {
    check(message) {
      if (message.type === "system" && message.subtype === "init") {
        if (message.apiKeySource !== API_KEY_SOURCE) throw new LocalizedError("anthropic.notApiKey", { source: message.apiKeySource });
        verified = true;
      } else if (!verified && MODEL_OUTPUT.has(message.type)) {
        throw new LocalizedError("anthropic.notApiKey", { source: "unknown" });
      }
    },
  };
}
