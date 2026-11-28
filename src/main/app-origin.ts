import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** The URL the renderer loads from: the electron-vite dev server in development, the bundled index.html otherwise. */
export function rendererEntry(env: NodeJS.ProcessEnv = process.env, mainDir: string = __dirname): URL {
  if (env.ELECTRON_RENDERER_URL) return new URL(env.ELECTRON_RENDERER_URL);
  return pathToFileURL(path.join(mainDir, "../renderer/index.html"));
}

/** True when `candidate` is the app's own renderer: the exact bundled file, or any page of the dev server origin. */
export function isAppUrl(candidate: string | undefined, entry: URL = rendererEntry()): boolean {
  const url = parse(candidate);
  if (!url) return false;
  if (entry.protocol === "file:") return url.protocol === "file:" && sameFile(url, entry);
  return url.origin === entry.origin;
}

/** Only https links may be handed to the system browser. */
export function isExternalLink(candidate: string): boolean {
  return parse(candidate)?.protocol === "https:";
}

/** Compares file URLs by decoded host path, so differing percent-encoding of the same file still matches. */
function sameFile(left: URL, right: URL): boolean {
  try {
    return fileURLToPath(left) === fileURLToPath(right);
  } catch {
    return false;
  }
}

function parse(candidate: string | undefined): URL | null {
  if (!candidate) return null;
  try {
    return new URL(candidate);
  } catch {
    return null;
  }
}
