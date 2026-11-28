import { Worker } from "node:worker_threads";

export const MAX_PATTERN_CHARS = 1_000;
export const MAX_LINE_CHARS = 4_000;
const BUDGET_MS = 2_000;

/**
 * Inline CommonJS so the worker needs no separate bundle entry: electron-vite emits the main
 * process as one file, and the same source runs unchanged under vitest.
 */
const WORKER_SOURCE = `
const { parentPort, workerData } = require("node:worker_threads");
const expression = new RegExp(workerData.pattern);
parentPort.on("message", (lines) => {
  const hits = [];
  for (let index = 0; index < lines.length; index += 1) if (expression.test(lines[index])) hits.push(index);
  parentPort.postMessage(hits);
});
`;

/** The model sees this message when its search pattern is too expensive. */
export class GrepTimeoutError extends Error {
  override name = "GrepTimeoutError";
  constructor(budgetMs: number) {
    super(`The search pattern exceeded its ${budgetMs} ms time budget; use a simpler regular expression.`);
  }
}

export interface LineMatcher {
  /** Resolves the indexes of the lines that match the pattern. */
  match(lines: string[]): Promise<number[]>;
  close(): Promise<void>;
}

/**
 * Matches lines against a model-supplied, already validated pattern in a worker thread, so a
 * catastrophic pattern cannot block the Electron main process. All calls share one time budget;
 * once it is spent the worker is terminated and the call rejects with GrepTimeoutError.
 */
export function lineMatcher(pattern: string, budgetMs = BUDGET_MS): LineMatcher {
  let worker: Worker | undefined;
  let left = budgetMs;
  const spawned = () => (worker ??= new Worker(WORKER_SOURCE, { eval: true, workerData: { pattern } }));

  return {
    async match(lines) {
      const started = Date.now();
      try {
        return await ask(spawned(), lines, left, () => new GrepTimeoutError(budgetMs));
      } finally {
        left -= Date.now() - started;
      }
    },
    async close() {
      await worker?.terminate();
      worker = undefined;
    },
  };
}

/** Sends one batch to the worker and waits at most `timeoutMs` for its answer, terminating it on expiry. */
function ask(worker: Worker, lines: string[], timeoutMs: number, timeout: () => Error): Promise<number[]> {
  return new Promise((resolve, reject) => {
    const settle = (finish: () => void) => {
      clearTimeout(timer);
      worker.off("message", onMessage);
      worker.off("error", onError);
      finish();
    };
    const onMessage = (hits: number[]) => settle(() => resolve(hits));
    const onError = (error: Error) => settle(() => reject(error));
    const timer = setTimeout(() => settle(() => {
      void worker.terminate();
      reject(timeout());
    }), Math.max(0, timeoutMs));
    worker.on("message", onMessage);
    worker.on("error", onError);
    worker.postMessage(lines);
  });
}
