import { describe, expect, it } from "vitest";
import { chunkText } from "./chunk";

describe("chunkText", () => {
  it("returns one chunk for short text", () => {
    const result = chunkText("A short paragraph.");
    expect(result.chunks).toHaveLength(1);
    expect(result.truncated).toBe(false);
    expect(result.chunks[0].text).toBe("A short paragraph.");
  });

  it("splits long text and preserves every paragraph somewhere", () => {
    const paragraphs = Array.from(
      { length: 20 },
      (_, index) => `Paragraph ${index} ${"word ".repeat(60)}`,
    );
    const text = paragraphs.join("\n\n");
    const result = chunkText(text, { maxChars: 1_000, overlapChars: 50 });

    expect(result.chunks.length).toBeGreaterThan(1);
    for (const paragraph of paragraphs) {
      const marker = paragraph.split(" ")[1];
      const found = result.chunks.some((chunk) =>
        chunk.text.includes(`Paragraph ${marker}`),
      );
      expect(found).toBe(true);
    }
  });

  it("keeps chunk indexes sequential", () => {
    const text = Array.from({ length: 10 }, () => "x".repeat(500)).join("\n\n");
    const result = chunkText(text, { maxChars: 1_200, overlapChars: 100 });
    result.chunks.forEach((chunk, index) => expect(chunk.index).toBe(index));
  });

  it("reports truncation when the chunk budget is exceeded", () => {
    const text = Array.from({ length: 40 }, (_, i) => `Block ${i}. ${"y".repeat(400)}`).join(
      "\n\n",
    );
    const result = chunkText(text, { maxChars: 800, maxChunks: 3 });
    expect(result.chunks).toHaveLength(3);
    expect(result.truncated).toBe(true);
  });

  it("hard-splits a single oversized paragraph", () => {
    const result = chunkText("z".repeat(5_000), { maxChars: 1_000, maxChunks: 10 });
    expect(result.chunks.length).toBeGreaterThan(1);
    expect(Math.max(...result.chunks.map((chunk) => chunk.text.length))).toBeLessThanOrEqual(
      1_000,
    );
  });
});
