import { createHash } from "node:crypto";

/** Collapses whitespace and removes invisible characters before hashing. */
export function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function contentHash(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

export const MAX_SOURCE_CHARS = 600_000;

export function assertSourceSize(text: string): void {
  if (text.length > MAX_SOURCE_CHARS) {
    throw new Error(
      `Source is too long (${text.length} characters). The limit is ${MAX_SOURCE_CHARS}.`,
    );
  }
}
