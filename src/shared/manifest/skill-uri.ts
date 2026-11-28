const SKILL_DOCUMENT = "/SKILL.md";
const URI = /^[a-z][a-z0-9+.-]*:\/\/[^\s?#]+$/i;

/** True for a URI prefix such as `skill://acme`: a scheme, at least one segment, no trailing slash. */
export function isUriPrefix(value: string): boolean {
  return URI.test(value) && !value.endsWith("/");
}

/** True for the URI of a skill's SKILL.md, such as `skill://acme/refunds/SKILL.md`. */
export function isSkillUri(value: string): boolean {
  return URI.test(value) && value.endsWith(SKILL_DOCUMENT) && skillPathName(value) !== null;
}

/**
 * The SEP-2640 URI of a skill: `<prefix>/<skill folder below its source>/SKILL.md`. A skill
 * that is the source folder itself is served directly at the prefix.
 */
export function skillUri(prefix: string, relative: string): string {
  const segments = relative.split("/").filter((segment) => segment && segment !== ".").map(encodeURIComponent);
  return [prefix, ...segments].join("/") + SKILL_DOCUMENT;
}

/**
 * The last segment of a skill URI's skill path, which SEP-2640 requires to equal the `name`
 * in the SKILL.md frontmatter. Null when the URI has no skill path.
 */
export function skillPathName(uri: string): string | null {
  if (!uri.endsWith(SKILL_DOCUMENT)) return null;
  const skillPath = uri.slice(0, -SKILL_DOCUMENT.length).replace(/^[a-z][a-z0-9+.-]*:\/\//i, "");
  const last = skillPath.split("/").pop();
  if (!last) return null;
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}
