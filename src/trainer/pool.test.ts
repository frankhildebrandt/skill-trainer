import { describe, expect, it } from "vitest";
import { isAbortError } from "./abort";
import { mapPool } from "./pool";

describe("mapPool", () => {
  it("keeps input order while running lanes in parallel", async () => {
    const results = await mapPool([30, 10, 20], 2, async (delay, index) => {
      await sleep(delay);
      return index;
    });
    expect(results).toEqual([0, 1, 2]);
  });

  it("starts no queued task once the signal is aborted", async () => {
    const controller = new AbortController();
    const started: number[] = [];
    const run = mapPool([1, 2, 3, 4], 1, async (item) => {
      started.push(item);
      controller.abort();
      return item;
    }, controller.signal);
    await expect(run).rejects.toSatisfy(isAbortError);
    expect(started).toEqual([1]);
  });

  it("waits for in-flight siblings before it rethrows the first failure", async () => {
    let siblingDone = false;
    const run = mapPool([0, 1], 2, async (item) => {
      if (item === 0) throw new Error("boom");
      await sleep(20);
      siblingDone = true;
      return item;
    });
    await expect(run).rejects.toThrow("boom");
    expect(siblingDone).toBe(true);
  });
});

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
