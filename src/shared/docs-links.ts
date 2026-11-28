/** Published documentation site; `homepage` in package.json plus `docs/`. */
export const DOCS_BASE_URL = "https://frankhildebrandt.github.io/skill-trainer/docs/";

/** Documentation pages the app links to, named by their file under docs/src/content/docs. */
export type DocsPage = "anbieter-und-abrechnung" | "einstellungen" | "fuer-welches-modell" | "glossar";

/** A documentation page, optionally at the id of one of its headings. */
export interface DocsLink {
  page: DocsPage;
  anchor?: string;
}

/** The absolute URL of a documentation page, at its heading anchor when one is given. */
export function docsUrl({ page, anchor }: DocsLink): string {
  const url = new URL(`${page}/`, DOCS_BASE_URL);
  if (anchor) url.hash = anchor;
  return url.href;
}
