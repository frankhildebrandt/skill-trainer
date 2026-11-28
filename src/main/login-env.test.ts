import { describe, expect, it, vi } from "vitest";
import { loadLoginEnv, loginEnvCommand, mergeLoginEnv, parseLoginEnv } from "./login-env";

const MARK = "__MARK__";

describe("parseLoginEnv", () => {
  it("reads NUL-separated variables between the markers and ignores shell noise around them", () => {
    const output = `Welcome!\n${MARK}PATH=/opt/homebrew/bin:/usr/bin\0MULTI=a\nb\0EQ=x=y\0${MARK}bye`;
    expect(parseLoginEnv(output, MARK)).toEqual({ PATH: "/opt/homebrew/bin:/usr/bin", MULTI: "a\nb", EQ: "x=y" });
  });

  it("returns nothing when a marker is missing", () => {
    expect(parseLoginEnv(`${MARK}PATH=/bin\0`, MARK)).toEqual({});
    expect(parseLoginEnv("PATH=/bin\0", MARK)).toEqual({});
  });

  it("skips entries without a name", () => {
    expect(parseLoginEnv(`${MARK}=oops\0broken\0A=1\0${MARK}`, MARK)).toEqual({ A: "1" });
  });
});

describe("mergeLoginEnv", () => {
  it("adds missing variables but never overrides ones already set", () => {
    const target: NodeJS.ProcessEnv = { HOME: "/Users/me", OPENAI_API_KEY: "from-launch" };
    mergeLoginEnv(target, { HOME: "/elsewhere", OPENAI_API_KEY: "from-shell", ANTHROPIC_API_KEY: "k" });
    expect(target).toEqual({ HOME: "/Users/me", OPENAI_API_KEY: "from-launch", ANTHROPIC_API_KEY: "k" });
  });

  it("puts the login PATH first and keeps launch-only PATH entries after it", () => {
    const target: NodeJS.ProcessEnv = { PATH: "/usr/bin:/bin:/app/bin" };
    mergeLoginEnv(target, { PATH: "/opt/homebrew/bin:/usr/bin:/bin" });
    expect(target.PATH).toBe("/opt/homebrew/bin:/usr/bin:/bin:/app/bin");
  });

  it("ignores variables that describe the helper shell itself", () => {
    const target: NodeJS.ProcessEnv = {};
    mergeLoginEnv(target, { _: "/usr/bin/env", SHLVL: "2", PWD: "/", OLDPWD: "/tmp", LANG: "de_DE.UTF-8" });
    expect(target).toEqual({ LANG: "de_DE.UTF-8" });
  });
});

describe("loginEnvCommand", () => {
  it("prints the environment NUL-separated between the markers", () => {
    expect(loginEnvCommand(MARK)).toBe(`printf '%s' '${MARK}'; env -0; printf '%s' '${MARK}'`);
  });
});

describe("loadLoginEnv", () => {
  it("runs the user's shell as an interactive login shell and merges its environment", async () => {
    const target: NodeJS.ProcessEnv = { SHELL: "/bin/zsh", PATH: "/usr/bin" };
    const run = vi.fn(async (_shell: string, _args: string[], marker: string) => `${marker}PATH=/opt/bin\0NPM_CONFIG_PREFIX=/p\0${marker}`);
    await loadLoginEnv({ platform: "darwin", env: target, run, log: vi.fn() });
    expect(run).toHaveBeenCalledWith("/bin/zsh", ["-ilc", expect.stringContaining("env -0")], expect.any(String));
    expect(target).toMatchObject({ PATH: "/opt/bin:/usr/bin", NPM_CONFIG_PREFIX: "/p" });
  });

  it("does nothing on Windows", async () => {
    const run = vi.fn();
    await loadLoginEnv({ platform: "win32", env: {}, run, log: vi.fn() });
    expect(run).not.toHaveBeenCalled();
  });

  it("logs and keeps the environment when the shell fails or times out", async () => {
    const target: NodeJS.ProcessEnv = { PATH: "/usr/bin" };
    const log = vi.fn();
    await loadLoginEnv({ platform: "linux", env: target, run: async () => { throw new Error("timed out"); }, log });
    expect(target).toEqual({ PATH: "/usr/bin" });
    expect(log).toHaveBeenCalledWith(expect.stringContaining("timed out"));
  });
});
