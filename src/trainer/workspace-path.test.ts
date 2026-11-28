import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { isReservedName, resolveWorkspacePath, UnsafePathError } from "./workspace-path";

let root: string;
let outside: string;
beforeEach(async () => {
  root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "workspace-path-")));
  outside = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "workspace-outside-")));
});
afterEach(async () => {
  await fs.rm(root, { recursive: true, force: true });
  await fs.rm(outside, { recursive: true, force: true });
});

describe("resolveWorkspacePath", () => {
  it("maps virtual, relative and in-root absolute paths into the workspace", async () => {
    expect(await resolveWorkspacePath(root, "/src/a.ts")).toEqual({ posix: "/src/a.ts", host: path.join(root, "src", "a.ts") });
    expect(await resolveWorkspacePath(root, "src\\a.ts")).toEqual({ posix: "/src/a.ts", host: path.join(root, "src", "a.ts") });
    expect(await resolveWorkspacePath(root, "./src/./a.ts")).toEqual({ posix: "/src/a.ts", host: path.join(root, "src", "a.ts") });
    expect(await resolveWorkspacePath(root, path.join(root, "src", "a.ts"))).toEqual({ posix: "/src/a.ts", host: path.join(root, "src", "a.ts") });
    expect(await resolveWorkspacePath(root, "/")).toEqual({ posix: "/", host: root });
    expect(await resolveWorkspacePath(root, ".")).toEqual({ posix: "/", host: root });
  });

  it("keeps foreign absolute paths inside the workspace instead of escaping", async () => {
    expect((await resolveWorkspacePath(root, "/etc/passwd")).host).toBe(path.join(root, "etc", "passwd"));
  });

  it("rejects traversal, including backslash separators", async () => {
    for (const input of ["../secret", "src/../../secret", "..\\secret", "src\\..\\..\\secret"]) {
      await expect(resolveWorkspacePath(root, input)).rejects.toThrow(UnsafePathError);
    }
  });

  it("rejects .git segments in any case and spelling", async () => {
    for (const input of [".git/config", "/.GIT/hooks/pre-commit", "sub/.Git", "a\\.git\\config", ".git", ".git./config", "git~1/config"]) {
      await expect(resolveWorkspacePath(root, input)).rejects.toThrow(/\.git/);
    }
  });

  it("rejects symlinks anywhere on the existing path", async () => {
    await fs.writeFile(path.join(outside, "secret.txt"), "secret");
    await fs.symlink(outside, path.join(root, "dir-link"));
    await fs.symlink(path.join(outside, "secret.txt"), path.join(root, "file-link"));
    await expect(resolveWorkspacePath(root, "dir-link/secret.txt")).rejects.toThrow(/Symlink/);
    await expect(resolveWorkspacePath(root, "dir-link/new/file.txt")).rejects.toThrow(/Symlink/);
    await expect(resolveWorkspacePath(root, "file-link")).rejects.toThrow(/Symlink/);
  });

  it("rejects non-string input", async () => {
    await expect(resolveWorkspacePath(root, 42)).rejects.toThrow(UnsafePathError);
  });
});

describe("isReservedName", () => {
  it("flags git metadata names only", () => {
    expect(isReservedName(".git")).toBe(true);
    expect(isReservedName(".GIT")).toBe(true);
    expect(isReservedName(".gitignore")).toBe(false);
    expect(isReservedName("git")).toBe(false);
  });
});
