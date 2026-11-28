import { describe, expect, it } from "vitest";
import { filterCursorRuns } from "../shared/cursor-runs";
import { assignmentText, cursorProjectSlug, messageText, runsFromMessages } from "./cursor-transcripts";

describe("cursor project slug", () => {
  it("matches Cursor's project folder names", () => {
    expect(cursorProjectSlug("/Users/frank/.t3/worktrees/skill-trainer/t3-51aea825")).toBe(
      "Users-frank-t3-worktrees-skill-trainer-t3-51aea825",
    );
    expect(cursorProjectSlug("/Users/frank/Library/Application Support/skill-trainer/sessions/2026-10-31T13:30:42.352Z/runs/train-3/workspace/")).toBe(
      "Users-frank-Library-Application-Support-skill-trainer-sessions-2026-10-31T13-30-42-352Z-runs-train-3-workspace",
    );
  });
});

describe("assignment text", () => {
  it("keeps the user query and drops Cursor wrappers", () => {
    const raw = "<manually_attached_skills>\nskill\n</manually_attached_skills>\n<user_query>\nSchreibe den Parser.\n</user_query>";
    expect(assignmentText(raw)).toBe("Schreibe den Parser.");
    expect(assignmentText("Baue das Modul.")).toBe("Baue das Modul.");
    expect(assignmentText("<system>hidden</system>")).toBe("");
  });

  it("reads nested message text", () => {
    expect(messageText({ message: { content: [{ type: "text", text: "Hallo" }] } })).toBe("Hallo");
  });
});

describe("transcript runs", () => {
  it("splits each user message into its own run and keeps the reply searchable", () => {
    const runs = runsFromMessages({
      idPrefix: "chat",
      runtime: "local",
      place: "widgets",
      createdAt: 10,
      messages: [
        { role: "user", text: "<user_query>Schreibe den Parser.</user_query>" },
        { role: "assistant", text: "Der Parser akzeptiert leere Dateien." },
        { role: "user", text: "Ergänze einen Test." },
      ],
    });
    expect(runs.map((run) => run.prompt)).toEqual(["Schreibe den Parser.", "Ergänze einen Test."]);
    expect(filterCursorRuns(runs, "leere Dateien", "all")).toHaveLength(1);
  });
});
