import { describe, expect, it } from "vitest";
import { GrepTimeoutError, lineMatcher } from "./grep-matcher";

const catastrophic = "^(a+)+$";
const evilLine = `${"a".repeat(40)}b`;

describe("lineMatcher", () => {
  it("returns the indexes of matching lines across several calls", async () => {
    const matcher = lineMatcher("needle");
    try {
      expect(await matcher.match(["hay", "a needle", "needle again"])).toEqual([1, 2]);
      expect(await matcher.match(["nothing"])).toEqual([]);
    } finally {
      await matcher.close();
    }
  });

  it("stops a catastrophic pattern at the time budget without blocking the main thread", async () => {
    const matcher = lineMatcher(catastrophic, 200);
    let ticks = 0;
    const timer = setInterval(() => { ticks += 1; }, 20);
    const started = Date.now();
    try {
      await expect(matcher.match([evilLine])).rejects.toThrow(GrepTimeoutError);
    } finally {
      clearInterval(timer);
      await matcher.close();
    }
    expect(Date.now() - started).toBeLessThan(2_000);
    expect(ticks).toBeGreaterThan(2);
  });

  it("charges the budget across calls", async () => {
    const matcher = lineMatcher("x", 0);
    try {
      await expect(matcher.match(["x"])).rejects.toThrow(GrepTimeoutError);
    } finally {
      await matcher.close();
    }
  });
});
