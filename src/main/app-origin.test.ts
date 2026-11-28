import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { isAppUrl, isExternalLink, rendererEntry } from "./app-origin";

const bundled = rendererEntry({}, "/opt/app/out/main");
const dev = rendererEntry({ ELECTRON_RENDERER_URL: "http://localhost:5173" }, "/opt/app/out/main");

describe("rendererEntry", () => {
  it("points at the bundled index.html or the dev server", () => {
    expect(bundled.href).toBe(pathToFileURL(path.join("/opt/app/out/renderer/index.html")).href);
    expect(dev.href).toBe("http://localhost:5173/");
  });
});

describe("isAppUrl", () => {
  it("accepts the bundled page with any query or hash and nothing else on file:", () => {
    expect(isAppUrl(`${bundled.href}?picker=runs`, bundled)).toBe(true);
    expect(isAppUrl(`${bundled.href}#top`, bundled)).toBe(true);
    expect(isAppUrl("file:///etc/passwd", bundled)).toBe(false);
    expect(isAppUrl(pathToFileURL("/opt/app/out/renderer/other.html").href, bundled)).toBe(false);
    expect(isAppUrl("http://localhost:5173/", bundled)).toBe(false);
  });

  it("compares bundled paths independent of percent-encoding", () => {
    const entry = rendererEntry({}, "/Applications/Skill Trainer [beta].app/Contents/Resources/app.asar/out/main");
    expect(isAppUrl("file:///Applications/Skill%20Trainer%20%5Bbeta%5D.app/Contents/Resources/app.asar/out/renderer/index.html", entry)).toBe(true);
    expect(isAppUrl("file:///Applications/Skill%20Trainer%20[beta].app/Contents/Resources/app.asar/out/renderer/index.html?picker=runs", entry)).toBe(true);
  });

  it("accepts only the dev server origin in development", () => {
    expect(isAppUrl("http://localhost:5173/?picker=runs", dev)).toBe(true);
    expect(isAppUrl("http://localhost:5173/src/main.tsx", dev)).toBe(true);
    expect(isAppUrl("http://localhost:5174/", dev)).toBe(false);
    expect(isAppUrl("https://example.com/", dev)).toBe(false);
    expect(isAppUrl(bundled.href, dev)).toBe(false);
  });

  it("rejects missing and malformed URLs", () => {
    expect(isAppUrl(undefined, bundled)).toBe(false);
    expect(isAppUrl("", bundled)).toBe(false);
    expect(isAppUrl("not a url", dev)).toBe(false);
  });
});

describe("isExternalLink", () => {
  it("lets only https links leave the app", () => {
    expect(isExternalLink("https://cursor.com/docs")).toBe(true);
    for (const url of ["http://example.com", "file:///Applications/Calculator.app", "javascript:alert(1)", "smb://host/share", "nonsense"]) {
      expect(isExternalLink(url)).toBe(false);
    }
  });
});
