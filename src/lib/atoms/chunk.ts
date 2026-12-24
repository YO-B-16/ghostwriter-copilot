export type Chunk = {
  index: number;
  text: string;
  start: number;
};

export type ChunkResult = {
  chunks: Chunk[];
  truncated: boolean;
};

const DEFAULT_MAX_CHARS = 12_000;
const DEFAULT_OVERLAP = 500;
const DEFAULT_MAX_CHUNKS = 16;

/**
 * Paragraph-aware chunking with a small overlap so an atom split across a
 * boundary is still recoverable. Long sources are truncated rather than
 * silently dropped; the caller reports `truncated` to the user.
 */
export function chunkText(
  text: string,
  options: {
    maxChars?: number;
    overlapChars?: number;
    maxChunks?: number;
  } = {},
): ChunkResult {
  const maxChars = options.maxChars ?? DEFAULT_MAX_CHARS;
  const overlapChars = options.overlapChars ?? DEFAULT_OVERLAP;
  const maxChunks = options.maxChunks ?? DEFAULT_MAX_CHUNKS;

  const paragraphs = text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  const chunks: Chunk[] = [];
  let current = "";
  let currentStart = 0;
  let offset = 0;
  let truncated = false;

  const pushCurrent = (): boolean => {
    if (!current.trim()) return false;
    chunks.push({ index: chunks.length, text: current.trim(), start: currentStart });
    if (chunks.length >= maxChunks) {
      truncated = true;
      return true;
    }
    return false;
  };

  for (const paragraph of paragraphs) {
    if (chunks.length >= maxChunks) {
      truncated = true;
      break;
    }

    // A single paragraph larger than the window is hard-split.
    if (paragraph.length > maxChars) {
      if (pushCurrent()) break;
      current = "";

      let rest = paragraph;
      let sliceStart = offset;

      while (rest.length > 0 && chunks.length < maxChunks) {
        const slice = rest.slice(0, maxChars);
        chunks.push({ index: chunks.length, text: slice, start: sliceStart });
        rest = rest.slice(maxChars);
        sliceStart += maxChars;
      }

      if (rest.length > 0) truncated = true;
      offset += paragraph.length + 2;
      continue;
    }

    const candidate = current ? `${current}\n\n${paragraph}` : paragraph;

    if (candidate.length > maxChars) {
      if (pushCurrent()) break;

      const tail = current.slice(-overlapChars);
      const withTail = tail ? `${tail}\n\n${paragraph}` : paragraph;
      current = withTail.length > maxChars ? paragraph : withTail;
      currentStart = withTail.length > maxChars ? offset : Math.max(0, offset - tail.length);
    } else {
      current = candidate;
    }

    offset += paragraph.length + 2;
  }

  if (current.trim() && chunks.length < maxChunks) {
    chunks.push({ index: chunks.length, text: current.trim(), start: currentStart });
  }

  if (chunks.length >= maxChunks) {
    const covered = chunks.reduce((sum, chunk) => sum + chunk.text.length, 0);
    if (covered < text.length * 0.95) truncated = true;
  }

  return { chunks, truncated };
}
