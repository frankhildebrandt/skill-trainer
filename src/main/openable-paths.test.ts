import { describe, expect, it } from "vitest";
import type { SessionEvent, Trajectory } from "../shared/types";
import { isOpenable, noteOpenable } from "./openable-paths";

function finished(keptWorkspace: string | null): SessionEvent {
  return { type: "run_finished", sessionId: "s", run: { keptWorkspace } as Trajectory };
}

describe("openable paths", () => {
  it("allows exactly the session folders and kept workspaces the backend reported", () => {
    noteOpenable({ type: "done", sessionId: "s", summary: { sessionDir: "/data/sessions/one" } } as SessionEvent);
    noteOpenable(finished("/data/sessions/one/runs/train-1/workspace"));
    noteOpenable(finished(null));
    expect(isOpenable("/data/sessions/one")).toBe(true);
    expect(isOpenable("/data/sessions/one/")).toBe(true);
    expect(isOpenable("/data/sessions/one/runs/train-1/workspace")).toBe(true);
    expect(isOpenable("/data/sessions/one/runs/train-1/workspace/Evil.app")).toBe(false);
    expect(isOpenable("/data/sessions/one/../../../Applications/Calculator.app")).toBe(false);
    expect(isOpenable("/Applications/Calculator.app")).toBe(false);
    expect(isOpenable(42)).toBe(false);
  });

  it("ignores unrelated events", () => {
    noteOpenable({ type: "log", message: "/tmp/elsewhere" });
    expect(isOpenable("/tmp/elsewhere")).toBe(false);
  });
});
