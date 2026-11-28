import { describe, expect, it, vi } from "vitest";
import { retryOnce } from "./retry-once";

describe("retryOnce", () => {
  it("returns a usable first reply without asking again", async () => {
    const ask = vi.fn(async () => ({ text: "good", problem: null }));
    const onRetry = vi.fn();
    expect(await retryOnce(ask, onRetry)).toBe("good");
    expect(ask).toHaveBeenCalledTimes(1);
    expect(onRetry).not.toHaveBeenCalled();
  });

  it("reports the problem and asks exactly once more with the previous reply", async () => {
    const ask = vi.fn()
      .mockResolvedValueOnce({ text: "bad", problem: "not JSON" })
      .mockResolvedValueOnce({ text: "still bad", problem: "not JSON" });
    const onRetry = vi.fn();
    expect(await retryOnce(ask, onRetry)).toBe("still bad");
    expect(onRetry).toHaveBeenCalledWith("not JSON");
    expect(ask).toHaveBeenNthCalledWith(2, { text: "bad", problem: "not JSON" });
    expect(ask).toHaveBeenCalledTimes(2);
  });
});
