export type CursorRuntime = "local" | "cloud";

export interface CursorRunOption {
  id: string;
  runtime: CursorRuntime;
  title: string;
  /** User text that becomes the training assignment. */
  prompt: string;
  /** Title, assignment, and reply text used by full-text search. */
  searchText: string;
  createdAt: number | null;
  /** Checkout folder or repository label. */
  place: string;
}

export interface CursorRunCatalog {
  workspacePath: string;
  runs: CursorRunOption[];
  warnings: string[];
}

/** Keeps the newest run of each prompt per runtime, newest first. */
export function dedupeRuns(runs: CursorRunOption[]): CursorRunOption[] {
  const sorted = [...runs].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  const seen = new Set<string>();
  const unique: CursorRunOption[] = [];
  for (const run of sorted) {
    const key = `${run.runtime}\n${run.prompt.replace(/\s+/g, " ").trim()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(run);
  }
  return unique;
}

/** Lower-case search terms of a picker query. */
export function searchTerms(query: string): string[] {
  return query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
}

/** Runs of the chosen runtime whose text contains every search term. */
export function filterCursorRuns(
  runs: CursorRunOption[],
  query: string,
  runtime: "all" | CursorRuntime,
): CursorRunOption[] {
  const terms = searchTerms(query);
  return runs.filter((run) => {
    if (runtime !== "all" && run.runtime !== runtime) return false;
    if (terms.length === 0) return true;
    const haystack = `${run.title}\n${run.prompt}\n${run.searchText}`.toLocaleLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

/** Text around the first search hit, or the prompt excerpt when nothing matches. */
export function matchSnippet(run: CursorRunOption, query: string): string {
  const terms = searchTerms(query);
  const source = run.searchText.replace(/\s+/g, " ").trim();
  if (terms.length === 0) return excerpt(run.prompt);
  const lower = source.toLocaleLowerCase();
  const term = terms.find((item) => lower.includes(item));
  if (!term) return excerpt(run.prompt);
  const at = lower.indexOf(term);
  const start = Math.max(0, at - 70);
  const end = Math.min(source.length, at + term.length + 140);
  const slice = source.slice(start, end).trim();
  return `${start > 0 ? "…" : ""}${slice}${end < source.length ? "…" : ""}`;
}

/** Single-line prompt preview for the picker. */
export function excerpt(prompt: string): string {
  const flat = prompt.replace(/\s+/g, " ").trim();
  return flat.length > 220 ? `${flat.slice(0, 219)}…` : flat;
}
