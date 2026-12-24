import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db/client";
import { atoms, sources, type Atom, type Source } from "@/db/schema";
import { completeJson } from "@/lib/ai/provider";
import { recordLlmCall } from "@/lib/ai/ledger";
import { chunkText } from "./chunk";
import { normalizeAtom, type RawAtom } from "./normalize";
import { ATOM_DESCRIPTIONS, ATOM_TYPES, type AtomType } from "./types";

/**
 * The atom payload is intentionally loose: a single malformed atom must not
 * invalidate an entire chunk. Content is normalised and filtered per atom.
 */
const responseSchema = z.object({
  atoms: z.array(z.unknown()).max(30),
});

export type ExtractionStats = {
  chunks: number;
  truncated: boolean;
  proposed: number;
  kept: number;
  skipped: number;
};

export type ExtractionResult = {
  atoms: Atom[];
  stats: ExtractionStats;
};

const SYSTEM_PROMPT = `You extract reusable content atoms from a long-form source so a writer can later build posts from them.

Atom types:
${ATOM_TYPES.map((type) => `- ${type}: ${ATOM_DESCRIPTIONS[type]}`).join("\n")}

Rules:
1. Only extract what is actually present in the text. Never add context, numbers, or conclusions.
2. Prefer verbatim quotes. When you paraphrase, keep the speaker's vocabulary.
3. Skip introductions, ads, sponsor reads, recaps, and filler.
4. One idea per atom. If a sentence contains two claims, split them.
5. An atom must be understandable without the surrounding paragraph.
6. Tags are short lowercase keywords, at most 6.
7. Return between 3 and 10 atoms. Fewer is better than padding.

Return JSON only: { "atoms": [ { "type", "text", "quote", "tags" } ] }`;

function buildUserPrompt(
  source: Source,
  chunk: { index: number; text: string },
  total: number,
): string {
  return [
    `SOURCE TITLE: ${source.title ?? "Untitled"}`,
    source.author ? `AUTHOR: ${source.author}` : null,
    source.url ? `URL: ${source.url}` : null,
    `CHUNK ${chunk.index + 1} of ${total}`,
    "---",
    chunk.text,
    "---",
  ]
    .filter(Boolean)
    .join("\n");
}

function normalizeKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .slice(0, 14)
    .join(" ");
}

function locate(
  chunkIndex: number,
  chunkText: string,
  atom: { text: string; quote?: string | null },
): string {
  const needle = (atom.quote ?? atom.text).slice(0, 80);
  const offset = chunkText.indexOf(needle);
  return offset >= 0 ? `chunk:${chunkIndex}@${offset}` : `chunk:${chunkIndex}`;
}

const MAX_TOTAL_ATOMS = 80;

export async function extractAtomsForSource(
  sourceId: string,
): Promise<ExtractionResult> {
  const db = getDb();
  const rows = await db.select().from(sources).where(eq(sources.id, sourceId)).limit(1);
  const source = rows[0];

  if (!source) throw new Error("Source not found.");

  const { chunks, truncated } = chunkText(source.rawText);
  if (chunks.length === 0) throw new Error("Source has no readable text.");

  const seen = new Set<string>();
  const collected: Array<{
    type: AtomType;
    text: string;
    quote: string | null;
    tags: string[];
    locator: string;
  }> = [];

  let proposed = 0;

  for (const chunk of chunks) {
    const result = await completeJson(
      responseSchema,
      [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: buildUserPrompt(source, chunk, chunks.length) },
      ],
      {
        tier: "cheap",
        temperature: 0.2,
        maxTokens: 4_000,
        // Extraction is mechanical; reasoning tokens add cost without quality.
        thinking: "disabled",
      },
    );

    await recordLlmCall("atomize", result.completion, {
      sourceId,
      chunk: chunk.index,
      chunks: chunks.length,
    });

    proposed += result.data.atoms.length;

    for (const raw of result.data.atoms) {
      if (typeof raw !== "object" || raw === null) continue;
      const atom = normalizeAtom(raw as RawAtom);
      if (!atom) continue;

      const key = normalizeKey(atom.text);
      if (key.length < 8 || seen.has(key)) continue;
      seen.add(key);

      collected.push({
        type: atom.type,
        text: atom.text,
        quote: atom.quote,
        tags: atom.tags,
        locator: locate(chunk.index, chunk.text, atom),
      });

      if (collected.length >= MAX_TOTAL_ATOMS) break;
    }

    if (collected.length >= MAX_TOTAL_ATOMS) break;
  }

  if (collected.length === 0) {
    throw new Error("The model returned no usable atoms for this source.");
  }

  // Re-running extraction replaces the previous set for this source.
  await db.delete(atoms).where(eq(atoms.sourceId, sourceId));

  const inserted = await db
    .insert(atoms)
    .values(
      collected.map((atom) => ({
        sourceId,
        type: atom.type,
        text: atom.text,
        quote: atom.quote,
        locator: atom.locator,
        tags: atom.tags,
      })),
    )
    .returning();

  return {
    atoms: inserted,
    stats: {
      chunks: chunks.length,
      truncated,
      proposed,
      kept: inserted.length,
      skipped: proposed - inserted.length,
    },
  };
}

export async function listAtomsForSource(sourceId: string): Promise<Atom[]> {
  return getDb()
    .select()
    .from(atoms)
    .where(eq(atoms.sourceId, sourceId))
    .orderBy(atoms.createdAt);
}
