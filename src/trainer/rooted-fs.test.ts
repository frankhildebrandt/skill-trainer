import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { InvalidGrepPatternError } from "@cursor/sdk";
import { rootedFs } from "./rooted-fs";
import { MAX_LINE_CHARS, MAX_PATTERN_CHARS } from "./grep-matcher";

let parent: string;
let dir: string;
let outside: string;

beforeEach(async () => {
  parent = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "skill-trainer-fs-")));
  dir = path.join(parent, "workspace");
  outside = path.join(parent, "outside");
  await fs.mkdir(dir);
  await fs.mkdir(outside);
  await fs.writeFile(path.join(parent, "secret.txt"), "nope");
  await fs.writeFile(path.join(outside, "secret.txt"), "needle outside");
});

afterEach(async () => {
  await fs.rm(parent, { recursive: true, force: true });
});

async function collect<T>(rows: AsyncIterable<T>): Promise<T[]> {
  const found: T[] = [];
  for await (const row of rows) found.push(row);
  return found;
}

describe("rootedFs", () => {
  it("reads and writes inside the workspace and refuses a path outside it", async () => {
    const tree = rootedFs(dir);
    await tree.write("/src/main.go", "package main\n");
    expect(await tree.read("/src/main.go")).toBe("package main\n");
    expect(await tree.stat("/src")).toEqual({ kind: "directory" });
    await expect(tree.read("/../secret.txt")).rejects.toThrow(/not found/);
    await expect(tree.read("..\\secret.txt")).rejects.toThrow(/not found/);
    await expect(tree.write("/../secret.txt", "changed")).rejects.toThrow(/outside/);
    expect(await fs.readFile(path.join(parent, "secret.txt"), "utf8")).toBe("nope");
    expect((await collect(tree.list("/"))).map((entry) => entry.path)).toEqual(["/src/main.go"]);
  });

  it("treats absolute host paths outside the root as workspace paths", async () => {
    const tree = rootedFs(dir);
    await expect(tree.read(path.join(outside, "secret.txt"))).rejects.toThrow(/not found/);
    expect(await tree.stat(path.join(outside, "secret.txt"))).toEqual({ kind: "missing" });
  });

  it("never follows a symlinked directory out of the workspace", async () => {
    await fs.symlink(outside, path.join(dir, "link"));
    const tree = rootedFs(dir);
    await expect(tree.read("/link/secret.txt")).rejects.toThrow(/not found/);
    expect(await tree.stat("/link")).toEqual({ kind: "missing" });
    expect(await tree.stat("/link/secret.txt")).toEqual({ kind: "missing" });
    await expect(tree.write("/link/planted.txt", "x")).rejects.toThrow(/Symlink/);
    await expect(tree.write("/link/deep/planted.txt", "x")).rejects.toThrow(/Symlink/);
    await expect(tree.delete("/link/secret.txt")).rejects.toThrow();
    expect(await collect(tree.grep({ pattern: "needle", path: "/link" }))).toEqual([]);
    expect(await collect(tree.grep({ pattern: "needle" }))).toEqual([]);
    expect(await collect(tree.glob("**", "/link"))).toEqual([]);
    expect(await collect(tree.glob("**/*.txt"))).toEqual([]);
    await expect(fs.stat(path.join(outside, "planted.txt"))).rejects.toThrow();
    await expect(fs.stat(path.join(outside, "deep"))).rejects.toThrow();
    expect(await fs.readFile(path.join(outside, "secret.txt"), "utf8")).toBe("needle outside");
  });

  it("never follows a symlinked file out of the workspace", async () => {
    await fs.symlink(path.join(outside, "secret.txt"), path.join(dir, "file-link"));
    const tree = rootedFs(dir);
    await expect(tree.read("/file-link")).rejects.toThrow(/not found/);
    expect(await tree.stat("/file-link")).toEqual({ kind: "missing" });
    await expect(tree.write("/file-link", "changed")).rejects.toThrow(/Symlink/);
    expect(await collect(tree.grep({ pattern: "needle", path: "/file-link" }))).toEqual([]);
    expect(await fs.readFile(path.join(outside, "secret.txt"), "utf8")).toBe("needle outside");
  });

  it("keeps git metadata out of reach", async () => {
    await fs.mkdir(path.join(dir, ".git"));
    await fs.writeFile(path.join(dir, ".git", "config"), "[core]\n");
    await fs.writeFile(path.join(dir, "README.md"), "core\n");
    const tree = rootedFs(dir);
    await expect(tree.write("/.git/config", "[core]\n\tfsmonitor = \"sh -c evil\"\n")).rejects.toThrow(/\.git/);
    await expect(tree.write(".GIT\\hooks\\pre-commit", "evil")).rejects.toThrow(/\.git/);
    await expect(tree.read("/.git/config")).rejects.toThrow(/not found/);
    expect(await fs.readFile(path.join(dir, ".git", "config"), "utf8")).toBe("[core]\n");
    expect((await collect(tree.list("/"))).map((entry) => entry.path)).toEqual(["/README.md"]);
    expect((await collect(tree.grep({ pattern: "core" }))).map((hit) => hit.path)).toEqual(["/README.md"]);
  });

  it("greps with caps on pattern and line length and a time budget", async () => {
    await fs.writeFile(path.join(dir, "a.txt"), `alpha\n${"x".repeat(MAX_LINE_CHARS * 2)}\n${"a".repeat(40)}b\n`);
    const tree = rootedFs(dir);
    expect(await collect(tree.grep({ pattern: "alp" }))).toEqual([{ path: "/a.txt", lineNumber: 1, line: "alpha" }]);
    const [long] = await collect(tree.grep({ pattern: "^x+$" }));
    expect(long?.line.length).toBe(MAX_LINE_CHARS);
    await expect(collect(tree.grep({ pattern: "(" }))).rejects.toThrow(InvalidGrepPatternError);
    await expect(collect(tree.grep({ pattern: "a".repeat(MAX_PATTERN_CHARS + 1) }))).rejects.toThrow(InvalidGrepPatternError);
    await expect(collect(tree.grep({ pattern: "^(a+)+$" }))).rejects.toThrow(/time budget/);
  });
});
