import { and, eq } from "drizzle-orm";
import { getActiveIdentityId } from "@/lib/identity/service";
import { getDb } from "@/db/client";
import { sources, type Source } from "@/db/schema";
import { extractArticle } from "./url";
import { extractYouTube } from "./youtube";
import {
  assertSourceSize,
  contentHash,
  countWords,
  normalizeText,
} from "./normalize";

export type IngestMode = "paste" | "url" | "youtube";

export type IngestInput = {
  mode: IngestMode;
  text?: string;
  url?: string;
  title?: string;
};

export type IngestResult = {
  source: Source;
  duplicate: boolean;
};

export async function ingestSource(
  input: IngestInput,
  identityId?: string,
): Promise<IngestResult> {
  const identity = identityId ?? (await getActiveIdentityId());
  let rawText: string;
  let title = input.title?.trim() || null;
  let author: string | null = null;
  let url: string | null = null;
  let publishedAt: Date | null = null;
  let kind: "paste" | "url" | "youtube";
  let extractionMethod: "manual_paste" | "readability" | "yt_dlp_captions";
  let extractionConfidence = 1;
  let metadata: Record<string, unknown> = {};

  if (input.mode === "paste") {
    if (!input.text || input.text.trim().length < 100) {
      throw new Error("Paste at least a few paragraphs (100 characters minimum).");
    }
    rawText = input.text;
    kind = "paste";
    extractionMethod = "manual_paste";
    extractionConfidence = 1;
  } else if (input.mode === "url") {
    if (!input.url) throw new Error("A URL is required.");
    const article = await extractArticle(input.url);
    rawText = article.text;
    kind = "url";
    url = input.url;
    title = title ?? article.title;
    author = article.author;
    extractionMethod = "readability";
    extractionConfidence = article.confidence;
    publishedAt = article.publishedTime ? new Date(article.publishedTime) : null;
    if (publishedAt && Number.isNaN(publishedAt.getTime())) publishedAt = null;
    metadata = { siteName: article.siteName };
  } else {
    if (!input.url) throw new Error("A YouTube URL or video ID is required.");
    const video = await extractYouTube(input.url);
    rawText = video.text;
    kind = "youtube";
    url = `https://www.youtube.com/watch?v=${video.videoId}`;
    title = title ?? video.title;
    author = video.author;
    extractionMethod = "yt_dlp_captions";
    extractionConfidence = video.confidence;
    metadata = {
      videoId: video.videoId,
      durationSeconds: video.durationSeconds,
      captionSource: "yt-dlp",
    };
  }

  const text = normalizeText(rawText);
  assertSourceSize(text);

  if (text.length < 100) {
    throw new Error("The extracted text is too short to be a useful source.");
  }

  const hash = contentHash(text);
  const db = getDb();

  const existing = await db
    .select()
    .from(sources)
    .where(
      and(
        eq(sources.identityId, identity),
        eq(sources.contentHash, hash),
      ),
    )
    .limit(1);

  if (existing[0]) {
    return { source: existing[0], duplicate: true };
  }

  const [created] = await db
    .insert(sources)
    .values({
      identityId: identity,
      kind,
      url,
      title,
      author,
      publishedAt,
      rawText: text,
      contentHash: hash,
      extractionMethod,
      extractionConfidence,
      wordCount: countWords(text),
      metadata: { ...metadata, ingestedAt: new Date().toISOString() },
    })
    .returning();

  return { source: created, duplicate: false };
}
