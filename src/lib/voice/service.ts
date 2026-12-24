import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { voiceSamples, type VoiceSample } from "@/db/schema";
import { getActiveIdentityId } from "@/lib/identity/service";

export type NewVoiceSample = {
  content: string;
  channel?: string;
  sourceUrl?: string | null;
  postedAt?: string | null;
};

export async function listVoiceSamples(
  identityId?: string,
  limit = 50,
): Promise<VoiceSample[]> {
  const id = identityId ?? (await getActiveIdentityId());
  return getDb()
    .select()
    .from(voiceSamples)
    .where(eq(voiceSamples.identityId, id))
    .orderBy(desc(voiceSamples.createdAt))
    .limit(limit);
}

export async function addVoiceSamples(
  samples: NewVoiceSample[],
  identityId?: string,
): Promise<VoiceSample[]> {
  const id = identityId ?? (await getActiveIdentityId());
  if (samples.length === 0) return [];

  return getDb()
    .insert(voiceSamples)
    .values(
      samples.map((sample) => ({
        identityId: id,
        channel: sample.channel ?? "linkedin",
        content: sample.content.trim(),
        sourceUrl: sample.sourceUrl?.trim() || null,
        postedAt: sample.postedAt ? new Date(sample.postedAt) : null,
      })),
    )
    .returning();
}

export async function deleteVoiceSample(
  id: string,
  identityId?: string,
): Promise<boolean> {
  const identity = identityId ?? (await getActiveIdentityId());
  const deleted = await getDb()
    .delete(voiceSamples)
    .where(and(eq(voiceSamples.id, id), eq(voiceSamples.identityId, identity)))
    .returning({ id: voiceSamples.id });
  return deleted.length > 0;
}

export async function getVoiceSamplesForPrompt(
  identityId: string,
  channel: string,
  limit = 4,
): Promise<VoiceSample[]> {
  const rows = await getDb()
    .select()
    .from(voiceSamples)
    .where(
      and(
        eq(voiceSamples.identityId, identityId),
        eq(voiceSamples.channel, channel),
      ),
    )
    .orderBy(desc(voiceSamples.createdAt))
    .limit(limit);

  if (rows.length > 0) return rows;

  // Fall back to any channel rather than losing the voice signal.
  return getDb()
    .select()
    .from(voiceSamples)
    .where(eq(voiceSamples.identityId, identityId))
    .orderBy(desc(voiceSamples.createdAt))
    .limit(limit);
}

export function renderExemplars(samples: VoiceSample[]): string {
  if (samples.length === 0) return "";
  return samples
    .map(
      (sample, index) =>
        `[EXEMPLAR ${index + 1}]\n${sample.content.slice(0, 1_200)}`,
    )
    .join("\n\n");
}
