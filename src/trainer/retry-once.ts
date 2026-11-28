/** One model reply and why it cannot be used yet. */
export interface Reply {
  text: string;
  /** Localized reason to ask again, or null when the reply is usable. */
  problem: string | null;
}

/**
 * Single-retry policy for structured model replies: asks once; when that reply has a
 * problem, reports it and asks exactly once more, passing the rejected reply. The
 * second reply is returned as is, so parsing it surfaces any remaining defect.
 */
export async function retryOnce(
  ask: (previous: Reply | null) => Promise<Reply>,
  onRetry: (problem: string) => void,
): Promise<string> {
  const first = await ask(null);
  if (first.problem === null) return first.text;
  onRetry(first.problem);
  return (await ask(first)).text;
}
