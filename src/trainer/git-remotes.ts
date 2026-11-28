/** Canonical host/owner/repo form of a Git remote URL, so SSH and HTTPS spellings compare equal. */
export function normalizeRepoUrl(input: string): string {
  let url = input.trim().toLowerCase();
  if (!url) return "";
  url = url.replace(/\.git$/, "");
  url = url.replace(/^git@([^:]+):/, "$1/");
  url = url.replace(/^ssh:\/\/(?:git@)?([^/]+)\//, "$1/");
  url = url.replace(/^https?:\/\/(?:[^@/]+@)?/, "");
  return url.replace(/\/+$/, "");
}

/** True when two remote URLs name the same repository, allowing one to be a path suffix of the other. */
export function sameRepo(left: string, right: string): boolean {
  const a = normalizeRepoUrl(left);
  const b = normalizeRepoUrl(right);
  if (!a || !b) return false;
  return a === b || a.endsWith(`/${b}`) || b.endsWith(`/${a}`);
}

/** Remote URLs from `git remote -v` output, without duplicates. */
export function parseRemotes(text: string): string[] {
  const urls = new Set<string>();
  for (const line of text.split("\n")) {
    const url = line.trim().split(/\s+/)[1];
    if (url) urls.add(url);
  }
  return [...urls];
}

/** Checkout folders from `git worktree list --porcelain` output. */
export function parseWorktrees(text: string): string[] {
  return text
    .split("\n")
    .filter((line) => line.startsWith("worktree "))
    .map((line) => line.slice("worktree ".length).trim())
    .filter(Boolean);
}
