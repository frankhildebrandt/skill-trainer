import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { LocalizedError } from "../shared/localized-error";

export interface CopyCommand {
  readonly command: string;
  readonly args: readonly string[];
}

export interface HeavyCopyOptions {
  readonly platform?: NodeJS.Platform;
  readonly runCommand?: (command: CopyCommand) => Promise<void>;
}

/**
 * The platform's copy-on-write copy for a dependency folder: an APFS clone on macOS,
 * a reflink where the file system supports it on Linux, and null everywhere else.
 */
export function nativeCopyCommand(platform: NodeJS.Platform, from: string, to: string): CopyCommand | null {
  if (platform === "darwin") return { command: "cp", args: ["-cR", from, to] };
  if (platform === "linux") return { command: "cp", args: ["-a", "--reflink=auto", from, to] };
  return null;
}

/**
 * Copies a dependency folder such as node_modules as real files, never as a link to the original.
 * Tries the native copy-on-write command first; when it is missing or fails, removes any partial
 * result and copies portably with Node, keeping symlinks inside the folder verbatim.
 */
export async function copyHeavyDir(from: string, to: string, options: HeavyCopyOptions = {}): Promise<void> {
  const native = nativeCopyCommand(options.platform ?? process.platform, from, to);
  if (native && (await succeeds(() => (options.runCommand ?? runCopyCommand)(native)))) return;
  await fs.rm(to, { recursive: true, force: true });
  try {
    await fs.cp(from, to, { recursive: true, verbatimSymlinks: true });
  } catch (error) {
    throw new LocalizedError("diagnostics.dependencyCopyFailed", { name: path.basename(from), code: errorCode(error) });
  }
}

/** Runs a copy command without output; rejects on a spawn error or a non-zero exit. */
function runCopyCommand({ command, args }: CopyCommand): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "ignore" });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} exited with ${code ?? "null"}`));
    });
  });
}

/** Whether the attempt resolves; its error only means the next strategy should run. */
async function succeeds(attempt: () => Promise<void>): Promise<boolean> {
  try {
    await attempt();
    return true;
  } catch {
    return false;
  }
}

/** The errno code of a file system error, or its message when there is none. */
function errorCode(error: unknown): string {
  if (error instanceof Error) return (error as NodeJS.ErrnoException).code ?? error.message;
  return String(error);
}
