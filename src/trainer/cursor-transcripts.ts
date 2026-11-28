import type { CursorRunOption, CursorRuntime } from "../shared/cursor-runs";

export interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}

const MAX_PROMPT = 20_000;
const MAX_SEARCH = 80_000;

/** Cursor names `~/.cursor/projects` folders by collapsing every non-alphanumeric run. */
export function cursorProjectSlug(filePath: string): string {
  return filePath.replace(/[\\/]+$/, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/** Pulls the typed request out of a Cursor transcript user message. */
export function assignmentText(raw: string): string {
  const tagged = [...raw.matchAll(/<user_query>([\s\S]*?)<\/user_query>/gi)]
    .map((match) => match[1]?.trim() ?? "")
    .filter(Boolean)
    .join("\n\n")
    .trim();
  if (tagged) return clip(tagged, MAX_PROMPT);
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith("<")) return "";
  return clip(trimmed, MAX_PROMPT);
}

/** Plain text of an SDK or transcript message, looking through nested `message` wrappers. */
export function messageText(message: unknown, depth = 0): string {
  if (typeof message === "string") return message.trim();
  if (!message || typeof message !== "object") return "";
  const record = message as { text?: unknown; content?: unknown; message?: unknown };
  const parts: string[] = [];
  if (typeof record.text === "string") parts.push(record.text);
  if (Array.isArray(record.content)) {
    for (const block of record.content) {
      if (typeof block === "string") parts.push(block);
      else if (block && typeof block === "object" && typeof (block as { text?: unknown }).text === "string") {
        parts.push((block as { text: string }).text);
      }
    }
  }
  const joined = parts.join("\n").trim();
  if (joined || depth >= 2 || record.message == null) return joined;
  return messageText(record.message, depth + 1);
}

/** Turns a transcript into one selectable run per user message; assistant replies stay searchable. */
export function runsFromMessages(input: {
  idPrefix: string;
  runtime: CursorRuntime;
  messages: Array<{ role: string; text: string }>;
  place: string;
  createdAt: number | null;
}): CursorRunOption[] {
  const runs: CursorRunOption[] = [];
  let current: { raw: string; extra: string[] } | null = null;
  let index = 0;

  const flush = () => {
    if (!current) return;
    const prompt = assignmentText(current.raw);
    const raw = current.raw;
    const extra = current.extra;
    current = null;
    if (!prompt) return;
    const searchable = [prompt, raw, ...extra].map((part) => part.replace(/<[^>]+>/g, " ")).join("\n");
    const createdAt = input.createdAt == null ? null : input.createdAt + index;
    runs.push({
      id: `${input.idPrefix}:${index}`,
      runtime: input.runtime,
      title: runTitle(prompt),
      prompt,
      searchText: clip(`${searchable}`, MAX_SEARCH),
      createdAt,
      place: input.place,
    });
    index += 1;
  };

  for (const message of input.messages) {
    if (message.role === "user") {
      flush();
      current = { raw: message.text, extra: [] };
    } else if (message.role === "assistant" && current) {
      current.extra.push(message.text);
    }
  }
  flush();
  return runs;
}

/** Prepends a label such as the checkout name to each run's search text. */
export function withSearchPrefix(runs: CursorRunOption[], prefix: string): CursorRunOption[] {
  const label = prefix.trim();
  if (!label) return runs;
  return runs.map((run) => ({ ...run, searchText: clip(`${label}\n${run.searchText}`, MAX_SEARCH) }));
}

/** First non-empty line of a prompt, shortened for the picker list. */
export function runTitle(prompt: string): string {
  const line = prompt.split("\n").map((part) => part.trim()).find(Boolean) ?? "Ohne Text";
  return line.length > 160 ? `${line.slice(0, 159)}…` : line;
}

function clip(text: string, max: number): string {
  return text.length <= max ? text : text.slice(0, max);
}
