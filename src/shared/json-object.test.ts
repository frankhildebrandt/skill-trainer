import { describe, expect, it } from "vitest";
import { firstJsonObject } from "./json-object";

describe("firstJsonObject", () => {
  it("finds a JSON object after an unclosed brace in prose", () => {
    const text = 'The parser opens a block with { and never closes it.\n{"reasoning":"Add the command.","edits":[]}';
    expect(firstJsonObject(text)).toBe('{"reasoning":"Add the command.","edits":[]}');
  });

  it("skips balanced braces that are not JSON", () => {
    expect(firstJsonObject('Call fn({ a: 1 }) first. {"ok":true}')).toBe('{"ok":true}');
  });

  it("prefers the outermost object and ignores braces inside strings", () => {
    const json = '{"files":[{"content":"function f() { return {}; }"}]}';
    expect(firstJsonObject(`Result: ${json}`)).toBe(json);
  });

  it("returns null while no object is complete", () => {
    expect(firstJsonObject('{"reasoning":"still streaming')).toBeNull();
    expect(firstJsonObject("no braces")).toBeNull();
  });
});
