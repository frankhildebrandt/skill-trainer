import { describe, expect, it, vi } from "vitest";
import { reportUsage, usageRecorder } from "./session-usage";

const tokens = (inputTokens: number) => ({ inputTokens, cachedInputTokens: 0, outputTokens: 1 });

describe("usageRecorder", () => {
  it("forwards every event and keeps the usage per agent", () => {
    const sink = vi.fn();
    const recorder = usageRecorder(sink);
    recorder.emit({ type: "log", message: "hi" });
    reportUsage(recorder.emit, "optimizer-1", "optimizer")(tokens(10));
    reportUsage(recorder.emit, "optimizer-1", "optimizer")(tokens(5));
    reportUsage(recorder.emit, "train-2", "target")(tokens(7));
    expect(sink).toHaveBeenCalledTimes(4);
    expect(sink).toHaveBeenCalledWith({ type: "run_usage", runId: "train-2", role: "target", usage: tokens(7) });
    expect(recorder.runs()).toEqual([
      { runId: "optimizer-1", role: "optimizer", usage: { inputTokens: 15, cachedInputTokens: 0, outputTokens: 2 } },
      { runId: "train-2", role: "target", usage: tokens(7) },
    ]);
  });
});
