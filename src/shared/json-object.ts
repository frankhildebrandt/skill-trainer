/** The first balanced `{…}` span in `text` that parses as JSON, or null. */
export function firstJsonObject(text: string): string | null {
  for (const candidate of jsonObjects(text)) return candidate;
  return null;
}

/**
 * Yields every balanced `{…}` span that parses as JSON, ordered by its opening brace,
 * so an enclosing object comes before the objects nested in it. Unclosed or invalid
 * braces, for example in prose before the JSON, do not stop the scan.
 */
export function* jsonObjects(text: string): Generator<string> {
  for (const [start, end] of balancedSpans(text)) {
    const candidate = text.slice(start, end + 1);
    if (parses(candidate)) yield candidate;
  }
}

/** One pass over `text`: brace pairs outside JSON strings, sorted by start. */
function balancedSpans(text: string): Array<[number, number]> {
  const spans: Array<[number, number]> = [];
  const open: number[] = [];
  let inString = false;
  let escape = false;
  for (let index = text.indexOf("{"); index >= 0 && index < text.length; index += 1) {
    const char = text[index];
    if (inString) {
      if (escape) escape = false;
      else if (char === "\\") escape = true;
      else if (char === "\"") inString = false;
      continue;
    }
    if (char === "\"" && open.length > 0) inString = true;
    else if (char === "{") open.push(index);
    else if (char === "}" && open.length > 0) spans.push([open.pop() as number, index]);
  }
  return spans.sort((left, right) => left[0] - right[0]);
}

function parses(candidate: string): boolean {
  try {
    JSON.parse(candidate);
    return true;
  } catch {
    return false;
  }
}
