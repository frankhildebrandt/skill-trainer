import { afterEach, describe, expect, it, vi } from "vitest";
import { runVerify } from "./verify";

const posix = process.platform !== "win32";

afterEach(() => { vi.unstubAllEnvs(); });

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function backgroundPid(output: string): number {
  return Number(/pid=(\d+)/.exec(output)?.[1]);
}

/** Killed orphans are reaped by init asynchronously, so poll briefly before declaring them alive. */
async function reaped(pid: number): Promise<boolean> {
  for (let attempt = 0; attempt < 40 && alive(pid); attempt += 1) await new Promise((done) => setTimeout(done, 50));
  return !alive(pid);
}

describe("runVerify", () => {
  it("records the command exit code", async () => {
    const ok = await runVerify("node -e \"process.exit(0)\"", process.cwd(), 10_000, new AbortController().signal);
    const bad = await runVerify("node -e \"process.exit(3)\"", process.cwd(), 10_000, new AbortController().signal);
    expect(ok.exitCode).toBe(0);
    expect(bad.exitCode).toBe(3);
  });

  it("hides credentials from the command but keeps PATH", async () => {
    vi.stubEnv("OPENAI_API_KEY", "sk-test");
    vi.stubEnv("SOME_SERVICE_TOKEN", "tok");
    const result = await runVerify("node -e \"console.log([process.env.OPENAI_API_KEY, process.env.SOME_SERVICE_TOKEN, Boolean(process.env.PATH)].join(','))\"",
      process.cwd(), 10_000, new AbortController().signal);
    expect(result.output).toBe(",,true");
  });

  it.runIf(posix)("finishes when a background child keeps the output pipe open and kills it", async () => {
    const started = Date.now();
    const result = await runVerify("sleep 30 & echo pid=$!", process.cwd(), 20_000, new AbortController().signal);
    expect(result.exitCode).toBe(0);
    expect(Date.now() - started).toBeLessThan(5_000);
    expect(await reaped(backgroundPid(result.output))).toBe(true);
  });

  it.runIf(posix)("kills the whole process group on timeout", async () => {
    const started = Date.now();
    const result = await runVerify("sleep 30 & echo pid=$!; sleep 30", process.cwd(), 300, new AbortController().signal);
    expect(result.exitCode).toBeNull();
    expect(Date.now() - started).toBeLessThan(5_000);
    expect(await reaped(backgroundPid(result.output))).toBe(true);
  });

  it.runIf(posix)("kills the whole process group on cancel", async () => {
    const controller = new AbortController();
    setTimeout(() => controller.abort(), 300);
    const started = Date.now();
    const result = await runVerify("sleep 30 & echo pid=$!; sleep 30", process.cwd(), 20_000, controller.signal);
    expect(result.exitCode).toBeNull();
    expect(Date.now() - started).toBeLessThan(5_000);
    expect(await reaped(backgroundPid(result.output))).toBe(true);
  });
});
