import { describe, expect, it } from "vitest";
import { isTransientStatus, retryDelayMs } from "./http-retry";

describe("HTTP retry policy", () => {
  it("retries rate limits and server errors only", () => {
    for (const status of [429, 500, 502, 503, 504]) expect(isTransientStatus(status), String(status)).toBe(true);
    for (const status of [400, 401, 403, 404, 422]) expect(isTransientStatus(status), String(status)).toBe(false);
  });

  it("backs off exponentially without a Retry-After header", () => {
    expect([0, 1, 2].map((attempt) => retryDelayMs(attempt, null))).toEqual([1000, 2000, 4000]);
  });

  it("honors Retry-After seconds and dates within a cap", () => {
    const now = Date.parse("2026-01-01T00:00:00Z");
    expect(retryDelayMs(0, "0")).toBe(0);
    expect(retryDelayMs(0, "7")).toBe(7000);
    expect(retryDelayMs(0, "Thu, 01 Jan 2026 00:00:03 GMT", now)).toBe(3000);
    expect(retryDelayMs(0, "86400")).toBe(60_000);
    expect(retryDelayMs(1, "soon")).toBe(2000);
  });
});
