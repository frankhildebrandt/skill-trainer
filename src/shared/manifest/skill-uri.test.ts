import { describe, expect, it } from "vitest";
import { isRepoPath, toRepoPath } from "./paths";
import { isSkillUri, isUriPrefix, skillPathName, skillUri } from "./skill-uri";

describe("skill URIs", () => {
  it("joins prefix and skill folder into the SEP-2640 form", () => {
    expect(skillUri("skill://acme", "billing/refunds")).toBe("skill://acme/billing/refunds/SKILL.md");
    expect(skillUri("skill://code-review", "")).toBe("skill://code-review/SKILL.md");
    expect(skillUri("github://owner/repo/skills", "my skill")).toBe("github://owner/repo/skills/my%20skill/SKILL.md");
  });

  it("names the last segment of the skill path", () => {
    expect(skillPathName("skill://acme/billing/refunds/SKILL.md")).toBe("refunds");
    expect(skillPathName("skill://code-review/SKILL.md")).toBe("code-review");
    expect(skillPathName("skill://acme/my%20skill/SKILL.md")).toBe("my skill");
    expect(skillPathName("skill://acme/refunds/README.md")).toBeNull();
  });

  it("accepts prefixes without a trailing slash and URIs that end in SKILL.md", () => {
    expect(isUriPrefix("skill://acme")).toBe(true);
    expect(isUriPrefix("skill://acme/")).toBe(false);
    expect(isUriPrefix("acme/skills")).toBe(false);
    expect(isUriPrefix("skill://acme?x=1")).toBe(false);
    expect(isSkillUri("skill://acme/refunds/SKILL.md")).toBe(true);
    expect(isSkillUri("skill://acme/refunds")).toBe(false);
  });
});

describe("repository paths", () => {
  it("accepts only normalized paths inside the project", () => {
    for (const path of ["skills", "skills/billing/refunds", ".cursor/skills/a"]) expect(isRepoPath(path), path).toBe(true);
    for (const path of ["", ".", "/abs", "../up", "skills/../x", "skills/", "./skills", "a\\b", "a//b"]) expect(isRepoPath(path), path).toBe(false);
  });

  it("turns platform paths into manifest keys", () => {
    expect(toRepoPath("skills\\billing\\refunds")).toBe("skills/billing/refunds");
    expect(toRepoPath("./skills/a/")).toBe("skills/a");
  });
});
