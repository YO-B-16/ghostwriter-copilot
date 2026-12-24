import { describe, expect, it } from "vitest";
import { extractJson } from "./provider";

describe("extractJson", () => {
  it("returns a bare JSON object unchanged", () => {
    expect(extractJson('{"a":1}')).toBe('{"a":1}');
  });

  it("strips markdown fences", () => {
    const raw = '```json\n{"a":1}\n```';
    expect(extractJson(raw)).toBe('{"a":1}');
  });

  it("ignores prose around the object", () => {
    const raw = 'Here is the result:\n{"a":1}\nHope this helps.';
    expect(extractJson(raw)).toBe('{"a":1}');
  });

  it("handles nested objects", () => {
    const raw = '{"a":{"b":{"c":1}}}';
    expect(extractJson(raw)).toBe(raw);
  });

  it("handles arrays", () => {
    expect(extractJson("```\n[1,2,3]\n```")).toBe("[1,2,3]");
  });

  it("returns the input when no JSON is present", () => {
    expect(extractJson("no json here")).toBe("no json here");
  });
});
