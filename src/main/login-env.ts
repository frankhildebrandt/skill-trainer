import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";

const TIMEOUT_MS = 5_000;
const SHELL_STATE = new Set(["_", "SHLVL", "PWD", "OLDPWD"]);

type RunShell = (shell: string, args: string[], marker: string) => Promise<string>;

interface LoadOptions {
  platform?: NodeJS.Platform;
  env?: NodeJS.ProcessEnv;
  run?: RunShell;
  log?: (message: string) => void;
}

/**
 * Apps started from Finder, the Dock or a desktop menu do not see the variables a terminal sets
 * (PATH additions, API keys). On macOS and Linux this asks the user's login shell for its
 * environment once and merges it into `env`; failures are logged and change nothing.
 */
export async function loadLoginEnv(options: LoadOptions = {}): Promise<void> {
  const { platform = process.platform, env = process.env, run = runShell, log = console.warn } = options;
  if (platform === "win32") return;
  const marker = `__SKILL_TRAINER_ENV_${randomUUID()}__`;
  try {
    const output = await run(env.SHELL || "/bin/sh", ["-ilc", loginEnvCommand(marker)], marker);
    mergeLoginEnv(env, parseLoginEnv(output, marker));
  } catch (error) {
    log(`Login shell environment not loaded: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/** The shell command that prints the environment NUL-separated between two markers. */
export function loginEnvCommand(marker: string): string {
  return `printf '%s' '${marker}'; env -0; printf '%s' '${marker}'`;
}

/** Reads `NAME=value` entries between the markers; anything the shell printed around them is ignored. */
export function parseLoginEnv(output: string, marker: string): Record<string, string> {
  const start = output.indexOf(marker);
  const end = output.lastIndexOf(marker);
  if (start < 0 || end <= start) return {};
  const entries = output.slice(start + marker.length, end).split("\0")
    .map((entry) => ({ entry, separator: entry.indexOf("=") }))
    .filter(({ separator }) => separator > 0)
    .map(({ entry, separator }) => [entry.slice(0, separator), entry.slice(separator + 1)] as const);
  return Object.fromEntries(entries);
}

/**
 * Adds variables the target lacks and never overrides a set one. PATH is combined instead:
 * the login shell's entries first, then launch-only entries.
 */
export function mergeLoginEnv(target: NodeJS.ProcessEnv, loaded: Record<string, string>): void {
  for (const [name, value] of Object.entries(loaded)) {
    if (SHELL_STATE.has(name)) continue;
    if (name === "PATH") target.PATH = combinePath(value, target.PATH);
    else if (target[name] === undefined) target[name] = value;
  }
}

/** Joins two PATH values in order without duplicates. */
function combinePath(first: string, second: string | undefined): string {
  return [...new Set([...first.split(":"), ...(second ?? "").split(":")].filter(Boolean))].join(":");
}

/** Runs the shell without a terminal and returns its output, killing it after the timeout. */
function runShell(shell: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = execFile(shell, args, { timeout: TIMEOUT_MS, maxBuffer: 4 * 1024 * 1024, encoding: "utf8" }, (error, stdout) => {
      if (error) reject(error);
      else resolve(stdout);
    });
    child.stdin?.end();
  });
}
