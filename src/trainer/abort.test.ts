import { describe, expect, it } from "vitest";
import { LocalizedError } from "../shared/localized-error";
import { abortError, isAbortError, throwIfAborted } from "./abort";

describe("abort errors", () => {
  it("creates a localized cancellation the trainer recognizes", () => {
    const error = abortError("runner.cancelled");
    expect(error).toBeInstanceOf(LocalizedError);
    expect(error.key).toBe("runner.cancelled");
    expect(isAbortError(error)).toBe(true);
  });

  it("defaults to the generic cancellation message", () => {
    expect(abortError().key).toBe("diagnostics.cancelled");
  });

  it("throws only once the signal is aborted", () => {
    const controller = new AbortController();
    expect(() => throwIfAborted(controller.signal)).not.toThrow();
    controller.abort();
    expect(() => throwIfAborted(controller.signal)).toThrow(expect.objectContaining({ name: "AbortError" }));
  });
});
