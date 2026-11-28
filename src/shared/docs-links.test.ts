import { describe, expect, it } from "vitest";
import { homepage } from "../../package.json";
import { DOCS_BASE_URL, docsUrl } from "./docs-links";

describe("docsUrl", () => {
  it("points into the documentation of the published homepage", () => {
    expect(DOCS_BASE_URL).toBe(`${homepage}docs/`);
  });

  it("links a page with the trailing slash the site uses", () => {
    expect(docsUrl({ page: "glossar" })).toBe("https://frankhildebrandt.github.io/skill-trainer/docs/glossar/");
  });

  it("appends a heading anchor and encodes umlauts", () => {
    expect(docsUrl({ page: "anbieter-und-abrechnung", anchor: "warum-kein-claude-abo" }))
      .toBe("https://frankhildebrandt.github.io/skill-trainer/docs/anbieter-und-abrechnung/#warum-kein-claude-abo");
    expect(docsUrl({ page: "glossar", anchor: "prüfung" })).toBe("https://frankhildebrandt.github.io/skill-trainer/docs/glossar/#pr%C3%BCfung");
  });
});
