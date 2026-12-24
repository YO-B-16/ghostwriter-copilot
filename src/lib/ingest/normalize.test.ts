import { describe, expect, it } from "vitest";
import {
  assertSourceSize,
  contentHash,
  countWords,
  normalizeText,
  MAX_SOURCE_CHARS,
} from "./normalize";

describe("normalizeText", () => {
  it("collapses whitespace and removes invisible characters", () => {
    const raw = "Hello\u200B   world\r\n\r\n\r\nNext   line";
    expect(normalizeText(raw)).toBe("Hello world\n\nNext line");
  });

  it("trims leading and trailing whitespace", () => {
    expect(normalizeText("\n\n  text  \n\n")).toBe("text");
  });
});

describe("contentHash", () => {
  it("is stable for identical content", () => {
    expect(contentHash("same")).toBe(contentHash("same"));
  });

  it("differs for different content", () => {
    expect(contentHash("a")).not.toBe(contentHash("b"));
  });
});

describe("countWords", () => {
  it("counts whitespace-separated tokens", () => {
    expect(countWords("one two  three\nfour")).toBe(4);
    expect(countWords("   ")).toBe(0);
  });
});

describe("assertSourceSize", () => {
  it("accepts text within the limit", () => {
    expect(() => assertSourceSize("small")).not.toThrow();
  });

  it("rejects text above the limit", () => {
    expect(() => assertSourceSize("x".repeat(MAX_SOURCE_CHARS + 1))).toThrow(
      /too long/i,
    );
  });
});
