/**
 * Minimal WebVTT parser: keeps spoken text, drops timestamps, cue identifiers,
 * cue settings and inline markup, and removes the duplicate lines produced by
 * rolling captions.
 */
export function parseVtt(raw: string): string {
  const lines = raw.replace(/^\uFEFF/, "").split(/\r?\n/);
  const kept: string[] = [];
  const seen = new Set<string>();

  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = lines[index].trim();
    const nextLine = lines[index + 1]?.trim() ?? "";

    if (!trimmed) continue;
    if (trimmed === "WEBVTT") continue;
    if (/^NOTE\b/.test(trimmed)) continue;
    if (/^STYLE\b/.test(trimmed)) continue;
    if (trimmed.includes("-->")) continue;
    if (/^\d+$/.test(trimmed)) continue;

    // A line immediately followed by a timing line is a cue identifier.
    if (nextLine.includes("-->")) continue;

    const text = decodeEntities(trimmed.replace(/<[^>]+>/g, "")).trim();
    if (!text) continue;

    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    kept.push(text);
  }

  return kept.join(" ").replace(/\s{2,}/g, " ").trim();
}

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}
