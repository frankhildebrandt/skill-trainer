import { describe, expect, it } from "vitest";
import { dedupeRuns, filterCursorRuns, matchSnippet, type CursorRunOption } from "./cursor-runs";

function run(overrides: Partial<CursorRunOption>): CursorRunOption {
  return { id: "chat:0", runtime: "local", title: "Schreibe den Parser.", prompt: "Schreibe den Parser.",
    searchText: "Schreibe den Parser.\nDer Parser akzeptiert leere Dateien.", createdAt: 10, place: "widgets", ...overrides };
}

describe("run search", () => {
  const runs = [run({}), run({ id: "chat:1", title: "Ergänze einen Test.", prompt: "Ergänze einen Test.", searchText: "Ergänze einen Test.", createdAt: 11 })];

  it("matches every term in the chosen runtime", () => {
    expect(filterCursorRuns(runs, "leere Dateien", "all")).toHaveLength(1);
    expect(filterCursorRuns(runs, "parser test", "all")).toHaveLength(0);
    expect(filterCursorRuns(runs, "Parser", "cloud")).toHaveLength(0);
    expect(filterCursorRuns(runs, "", "local")).toHaveLength(2);
  });

  it("drops duplicate prompts and keeps the newer one", () => {
    const older = run({ id: "old", createdAt: 1 });
    const newer = run({ id: "new", createdAt: 50 });
    expect(dedupeRuns([older, newer]).map((item) => item.id)).toEqual(["new"]);
  });

  it("shows the text around the first hit, or the prompt without a query", () => {
    expect(matchSnippet(runs[0]!, "leere")).toContain("leere Dateien");
    expect(matchSnippet(runs[0]!, "")).toBe("Schreibe den Parser.");
  });
});
