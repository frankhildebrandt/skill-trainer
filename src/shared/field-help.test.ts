import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { DocsLink, DocsPage } from "./docs-links";
import { FIELD_HELP, helpTextKey, type HelpTopic } from "./field-help";
import { messages } from "./i18n";
import { BILLING_DOCS, PROVIDER_KINDS, describeProvider } from "./provider";

/** Heading ids as Astro derives them: lower case, punctuation dropped, spaces become hyphens. */
function headingIds(page: DocsPage): Set<string> {
  const markdown = readFileSync(new URL(`../../docs/src/content/docs/${page}.md`, import.meta.url), "utf8");
  const headings = [...markdown.matchAll(/^#{2,6} (.+)$/gm)].map((match) => match[1]);
  return new Set(headings.map((heading) => heading.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, "").trim().replace(/\s/g, "-")));
}

/** Fails unless the page exists and, when an anchor is given, has a heading with that id. */
function expectDocsTarget({ page, anchor }: DocsLink): void {
  const ids = headingIds(page);
  if (anchor) expect(ids, `${page}#${anchor}`).toContain(anchor);
}

describe("field help", () => {
  const topics = Object.keys(FIELD_HELP) as HelpTopic[];

  it("links every topic to an existing documentation heading", () => {
    for (const topic of topics) expectDocsTarget(FIELD_HELP[topic]);
  });

  it("has a tooltip text for every topic", () => {
    for (const topic of topics) expect(messages.de[helpTextKey(topic)], topic).toBeTruthy();
  });

  it("derives heading ids the way the documentation build does", () => {
    expect(headingIds("anbieter-und-abrechnung")).toContain("warum-kein-umweg-über-die-lokale-claude-cli");
    expect(headingIds("glossar")).toContain("übernommen-und-verworfen");
  });
});

describe("provider setup links", () => {
  it("points the setup notes of providers to existing documentation headings", () => {
    const links = PROVIDER_KINDS.map((kind) => describeProvider(kind).setupDocs).filter((link) => link !== undefined);
    expect(links).toContainEqual({ page: "anbieter-und-abrechnung", anchor: "warum-kein-claude-abo" });
    for (const link of links) expectDocsTarget(link);
  });

  it("points the billing notes to the provider table", () => {
    expectDocsTarget(BILLING_DOCS);
  });
});
