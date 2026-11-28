import type { SDKResultMessage } from "@anthropic-ai/claude-agent-sdk";
import { describe, expect, it } from "vitest";
import { LocalizedError } from "../shared/localized-error";
import { settleResult } from "./claude-result";
import { RunFailure } from "./run-failure";

const success = (fields: Record<string, unknown> = {}) => ({ type: "result", subtype: "success", is_error: false, result: "All green.", ...fields }) as unknown as SDKResultMessage;
const failure = (subtype: string, errors: string[] = []) => ({ type: "result", subtype, is_error: true, errors }) as unknown as SDKResultMessage;

function thrown(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  return null;
}

describe("settleResult", () => {
  it("returns the final answer of a successful session", () => {
    expect(settleResult(success(), undefined, "claude-opus-5-5")).toBe("All green.");
  });

  it("fails only the run when it hits a per-run limit or ends without a result", () => {
    expect(thrown(() => settleResult(failure("error_max_turns"), undefined, "m"))).toEqual(new RunFailure("provider.toolLimit"));
    expect(thrown(() => settleResult(failure("error_max_structured_output_retries"), undefined, "m"))).toBeInstanceOf(RunFailure);
    expect(thrown(() => settleResult(undefined, undefined, "m"))).toEqual(new RunFailure("provider.incomplete"));
  });

  it("stops the session for a rejected key, an unknown model or an execution error", () => {
    expect(thrown(() => settleResult(success({ is_error: true }), "authentication_failed", "m"))).toEqual(new LocalizedError("anthropic.keyRejected"));
    expect(thrown(() => settleResult(success({ is_error: true, api_error_status: 401 }), undefined, "m"))).toEqual(new LocalizedError("anthropic.keyRejected"));
    expect(thrown(() => settleResult(success({ is_error: true }), "billing_error", "m"))).toEqual(new LocalizedError("anthropic.keyRejected"));
    expect(thrown(() => settleResult(success({ is_error: true }), "model_not_found", "claude-x"))).toEqual(new LocalizedError("anthropic.unknownModel", { model: "claude-x" }));
    const execution = thrown(() => settleResult(failure("error_during_execution", ["overloaded", "gave up"]), undefined, "m"));
    expect(execution).toEqual(new LocalizedError("anthropic.failed", { reason: "overloaded; gave up" }));
    expect(execution).not.toBeInstanceOf(RunFailure);
  });

  it("reports the result text of a failed successful-shaped result", () => {
    expect(thrown(() => settleResult(success({ is_error: true, result: "API Error: 529" }), undefined, "m"))).toEqual(new LocalizedError("anthropic.failed", { reason: "API Error: 529" }));
  });
});
