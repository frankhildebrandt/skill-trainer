import fs from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { copyHeavyDir, nativeCopyCommand, type CopyCommand } from "./heavy-copy";

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => fs.rm(root, { recursive: true, force: true })));
});

describe("nativeCopyCommand", () => {
  it("clones with APFS copy-on-write on macOS", () => {
    expect(nativeCopyCommand("darwin", "/a/node_modules", "/b/node_modules")).toEqual({
      command: "cp",
      args: ["-cR", "/a/node_modules", "/b/node_modules"],
    });
  });

  it("reflinks where possible on Linux", () => {
    expect(nativeCopyCommand("linux", "/a/.venv", "/b/.venv")).toEqual({
      command: "cp",
      args: ["-a", "--reflink=auto", "/a/.venv", "/b/.venv"],
    });
  });

  it.each(["win32", "freebsd", "openbsd"] as const)("leaves %s to the portable copy", (platform) => {
    expect(nativeCopyCommand(platform, "/a/venv", "/b/venv")).toBeNull();
  });
});

describe("copyHeavyDir", () => {
  it("copies real files and keeps symlinks as links on this platform", async () => {
    const { from, to } = await fixture();
    await copyHeavyDir(from, to);
    await expectFaithfulCopy(from, to);
  });

  it("falls back to the portable copy after a failed native copy", async () => {
    const { from, to } = await fixture();
    const failing = async ({ args }: CopyCommand) => {
      const dest = args.at(-1) ?? "";
      await fs.mkdir(path.join(dest, "half"), { recursive: true });
      throw new Error("clone unsupported");
    };
    await copyHeavyDir(from, to, { platform: "darwin", runCommand: failing });
    await expectFaithfulCopy(from, to);
    await expect(fs.lstat(path.join(to, "half"))).rejects.toThrow();
  });

  it("uses the portable copy where no native command exists", async () => {
    const { from, to } = await fixture();
    const unexpected = () => Promise.reject(new Error("native copy must not run"));
    await copyHeavyDir(from, to, { platform: "win32", runCommand: unexpected });
    await expectFaithfulCopy(from, to);
  });

  it("reports a localized error when every copy fails", async () => {
    const { root } = await fixture();
    const missing = path.join(root, "missing", "node_modules");
    await expect(copyHeavyDir(missing, path.join(root, "out", "node_modules"), { platform: "win32" }))
      .rejects.toMatchObject({ name: "LocalizedError", key: "diagnostics.dependencyCopyFailed" });
  });
});

/** Builds a small node_modules tree with a nested package, a relative bin link and an executable. */
async function fixture(): Promise<{ root: string; from: string; to: string }> {
  const scratch = path.join(process.cwd(), ".tmp-tests");
  await fs.mkdir(scratch, { recursive: true });
  const root = await fs.mkdtemp(path.join(scratch, "heavy-"));
  roots.push(root);
  const from = path.join(root, "src", "node_modules");
  const pkg = path.join(from, "tool");
  await fs.mkdir(path.join(pkg, "lib"), { recursive: true });
  await fs.mkdir(path.join(from, ".bin"));
  await fs.writeFile(path.join(pkg, "package.json"), "{\"name\":\"tool\"}\n");
  await fs.writeFile(path.join(pkg, "lib", "cli.js"), "#!/usr/bin/env node\n", { mode: 0o755 });
  await fs.symlink(path.join("..", "tool", "lib", "cli.js"), path.join(from, ".bin", "tool"));
  const to = path.join(root, "dest", "node_modules");
  await fs.mkdir(path.dirname(to), { recursive: true });
  return { root, from, to };
}

/** The copy holds its own files, keeps relative links verbatim and leaves the original untouched. */
async function expectFaithfulCopy(from: string, to: string): Promise<void> {
  expect((await fs.lstat(to)).isSymbolicLink()).toBe(false);
  expect(await fs.readFile(path.join(to, "tool", "package.json"), "utf8")).toBe("{\"name\":\"tool\"}\n");
  expect(await fs.readlink(path.join(to, ".bin", "tool"))).toBe(path.join("..", "tool", "lib", "cli.js"));
  if (process.platform !== "win32") {
    expect((await fs.stat(path.join(to, "tool", "lib", "cli.js"))).mode & 0o111).not.toBe(0);
  }
  await fs.writeFile(path.join(to, "tool", "package.json"), "changed\n");
  expect(await fs.readFile(path.join(from, "tool", "package.json"), "utf8")).toBe("{\"name\":\"tool\"}\n");
}
