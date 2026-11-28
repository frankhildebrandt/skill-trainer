import { translate, type Translate } from "../shared/i18n";
import { spawn, type ChildProcess } from "node:child_process";
import { childEnv } from "./child-env";

export interface VerifyResult {
  exitCode: number | null;
  output: string;
}

const MAX_OUTPUT_CHARS = 20_000;
/** Background children may keep the pipes open after the shell exits; wait this long for late output. */
const DRAIN_GRACE_MS = 500;
const ownsGroup = process.platform !== "win32";

/**
 * Runs a shell command in its own process group without credentials in its environment.
 * Timeout and cancel kill the whole group, so grandchildren cannot keep the run alive,
 * and leftovers are killed once the shell has exited.
 */
export function runVerify(command: string, cwd: string, timeoutMs: number, signal: AbortSignal, t: Translate = (key, values) => translate("de", key, values)): Promise<VerifyResult> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve({ exitCode: null, output: t("diagnostics.verifyCancelled") });
      return;
    }

    const child = spawn(command, {
      cwd,
      shell: true,
      env: childEnv(),
      detached: ownsGroup,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const output = outputTail(child);
    const kill = () => killGroup(child);
    let drain: NodeJS.Timeout | undefined;
    let settled = false;

    const finish = (result: VerifyResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      clearTimeout(drain);
      signal.removeEventListener("abort", kill);
      kill();
      resolve(result);
    };

    const timer = setTimeout(kill, timeoutMs);
    signal.addEventListener("abort", kill, { once: true });
    child.on("error", (err) => finish({ exitCode: null, output: err.message }));
    child.on("exit", (code) => {
      drain = setTimeout(() => finish({ exitCode: code, output: output() }), DRAIN_GRACE_MS);
    });
    child.on("close", (code) => finish({ exitCode: code, output: output() }));
  });
}

/** Collects the last characters of stdout and stderr; the returned function reads them trimmed. */
function outputTail(child: ChildProcess): () => string {
  let output = "";
  const take = (chunk: Buffer | string) => {
    output += chunk.toString();
    if (output.length > MAX_OUTPUT_CHARS) output = output.slice(-MAX_OUTPUT_CHARS);
  };
  child.stdout?.on("data", take);
  child.stderr?.on("data", take);
  return () => output.trim();
}

/** Kills the child's process group on POSIX; falls back to the child alone on Windows or failure. */
function killGroup(child: ChildProcess): void {
  if (!ownsGroup || child.pid === undefined) {
    child.kill("SIGKILL");
    return;
  }
  try {
    process.kill(-child.pid, "SIGKILL");
  } catch {
    child.kill("SIGKILL");
  }
}
