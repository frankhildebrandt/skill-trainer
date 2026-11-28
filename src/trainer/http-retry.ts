/** Retries after the first attempt for rate limits, server errors and network failures. */
export const MAX_RETRIES = 3;

const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 60_000;

/** True for rate limits and server errors, which usually pass on their own. */
export function isTransientStatus(status: number): boolean {
  return status === 429 || (status >= 500 && status <= 599);
}

/** Waits per Retry-After (seconds or HTTP date) when given, else exponentially; capped. */
export function retryDelayMs(attempt: number, retryAfter: string | null, now = Date.now()): number {
  const hinted = retryAfterMs(retryAfter, now);
  return Math.min(MAX_DELAY_MS, hinted ?? BASE_DELAY_MS * 2 ** attempt);
}

/** Resolves after `ms`, or rejects with the signal's reason once it aborts. */
export function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

function retryAfterMs(value: string | null, now: number): number | null {
  if (!value?.trim()) return null;
  if (/^\d+$/.test(value.trim())) return Number(value.trim()) * 1000;
  const date = Date.parse(value);
  return Number.isNaN(date) ? null : Math.max(0, date - now);
}
