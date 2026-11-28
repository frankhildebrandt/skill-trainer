import { throwIfAborted } from "./abort";

/**
 * Runs `worker` over `items` with at most `limit` tasks in flight and keeps input order.
 * No lane starts a queued task after a failure or once `signal` aborts. On failure it
 * waits until every in-flight task has settled, then rethrows the first error.
 */
export async function mapPool<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
  signal?: AbortSignal,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const state: { failure?: { error: unknown } } = {};
  const lanes = Math.max(1, Math.min(limit, items.length));

  async function lane(): Promise<void> {
    while (!state.failure && cursor < items.length) {
      const index = cursor;
      cursor += 1;
      try {
        throwIfAborted(signal);
        results[index] = await worker(items[index] as T, index);
      } catch (error) {
        state.failure ??= { error };
      }
    }
  }

  await Promise.all(Array.from({ length: lanes }, () => lane()));
  if (state.failure) throw state.failure.error;
  return results;
}
