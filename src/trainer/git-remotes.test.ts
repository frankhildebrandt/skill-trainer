import { describe, expect, it } from "vitest";
import { normalizeRepoUrl, parseRemotes, parseWorktrees, sameRepo } from "./git-remotes";

describe("repository urls", () => {
  it("treats ssh, https, and .git suffixes as the same repo", () => {
    expect(normalizeRepoUrl("git@github.com:acme/widgets.git")).toBe("github.com/acme/widgets");
    expect(sameRepo("https://github.com/acme/widgets.git", "ssh://git@github.com/acme/widgets")).toBe(true);
    expect(sameRepo("https://github.com/acme/widgets", "https://github.com/acme/other")).toBe(false);
  });

  it("parses git worktree and remote output", () => {
    expect(parseWorktrees("worktree /tmp/main\nHEAD abc\n\nworktree /tmp/feature\n")).toEqual(["/tmp/main", "/tmp/feature"]);
    expect(parseRemotes("origin\tgit@github.com:acme/widgets.git (fetch)\norigin\tgit@github.com:acme/widgets.git (push)\n")).toEqual([
      "git@github.com:acme/widgets.git",
    ]);
  });
});
