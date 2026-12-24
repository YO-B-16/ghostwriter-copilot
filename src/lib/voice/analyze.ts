import { z } from "zod";
import { completeJson } from "@/lib/ai/provider";
import { recordLlmCall } from "@/lib/ai/ledger";
import { getActiveIdentityId } from "@/lib/identity/service";
import { getProfile, saveProfile } from "@/lib/profiles/service";
import { parseProfile, type ProfileType } from "@/lib/schemas/profiles";
import { deepMerge } from "@/lib/interview/merge";
import { listVoiceSamples } from "./service";

const analysisSchema = z.object({
  default_register: z.string().max(80).default(""),
  sentence_length_distribution: z.string().max(200).default(""),
  paragraph_length: z.string().max(120).default(""),
  opening_moves: z.array(z.string().max(100)).max(6).default([]),
  closing_moves: z.array(z.string().max(100)).max(6).default([]),
  punctuation_habits: z.array(z.string().max(80)).max(6).default([]),
  signature_phrases: z.array(z.string().max(80)).max(12).default([]),
  banned_phrases: z.array(z.string().max(80)).max(12).default([]),
  hedge_level: z.string().max(100).default(""),
  first_person_stance: z.string().max(100).default(""),
  cta_style: z.string().max(150).default(""),
  emoji_usage: z.string().max(60).default(""),
  hashtag_usage: z.string().max(60).default(""),
  confidence: z.enum(["low", "medium", "high"]).default("medium"),
  notes: z.string().max(600).default(""),
});

export type VoiceAnalysis = z.infer<typeof analysisSchema>;

function cleanPhrases(values: string[], existing: string[]): string[] {
  const merged = [...existing, ...values]
    .map((value) => value.trim())
    .filter(
      (value) =>
        value.length >= 4 &&
        /[a-z]/i.test(value) &&
        !/^[-–—]?\s*(alex|hormozi)\b/i.test(value) &&
        /[a-z]{2,}/i.test(value),
    );
  return [...new Set(merged)].slice(0, 12);
}

function dropEmpty<T extends Record<string, unknown>>(value: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter(([, item]) => {
      if (item == null) return false;
      if (typeof item === "string") return item.trim().length > 0;
      if (Array.isArray(item)) return item.length > 0;
      return true;
    }),
  ) as Partial<T>;
}

export async function analyzeVoice(identityId?: string): Promise<{
  analysis: VoiceAnalysis;
  samples: number;
  profilesUpdated: ProfileType[];
}> {
  const identity = identityId ?? (await getActiveIdentityId());
  const samples = await listVoiceSamples(identity, 20);

  if (samples.length < 3) {
    throw new Error(
      "Add at least three real posts before deriving a voice. Three to twenty is the useful range.",
    );
  }

  const corpus = samples
    .map(
      (sample, index) =>
        `--- SAMPLE ${index + 1} (${sample.channel}) ---\n${sample.content.slice(0, 1_500)}`,
    )
    .join("\n\n");

  const system = `You analyse a person's real writing to extract voice rules for a ghostwriter.

Rules:
- Derive only patterns that are visible in the samples. Do not infer biography, beliefs or business facts.
- Signature phrases must appear verbatim in the samples. Use 2–6 word phrases that are distinctive to this writer.
- Never return punctuation, a single word, a generic grammar pattern, or a sign-off such as "- Alex".
- Banned phrases are clichés or habits this writer avoids, or words that would break the voice.
- Sentence length and paragraph length are observed patterns, not aspirations.
- If the samples are too short or inconsistent, lower the confidence and say why in notes.

Return JSON with: default_register, sentence_length_distribution, paragraph_length,
opening_moves[], closing_moves[], punctuation_habits[], signature_phrases[],
banned_phrases[], hedge_level, first_person_stance, cta_style, emoji_usage,
hashtag_usage, confidence, notes.`;

  const result = await completeJson(
    analysisSchema,
    [
      { role: "system", content: system },
      { role: "user", content: `Analyse these ${samples.length} samples:\n\n${corpus}` },
    ],
    { tier: "strong", temperature: 0.2, maxTokens: 2_500, thinking: "disabled" },
  );

  await recordLlmCall("voice_analysis", result.completion, {
    identityId: identity,
    samples: samples.length,
  });

  const analysis = result.data;
  const updated: ProfileType[] = [];

  const personal = await getProfile("personal_profile", identity);
  if (personal) {
    const existingVoice =
      (personal.json.voice_style_card as Record<string, unknown>) ?? {};
    const recurring = analysis.signature_phrases.filter(
      (phrase) =>
        samples.filter((sample) =>
          sample.content.toLowerCase().includes(phrase.toLowerCase()),
        ).length >= 2,
    );
    const signaturePhrases = cleanPhrases(
      recurring,
      Array.isArray(existingVoice.signature_phrases)
        ? (existingVoice.signature_phrases as string[])
        : [],
    );
    const bannedPhrases = cleanPhrases(
      analysis.banned_phrases,
      Array.isArray(existingVoice.banned_phrases)
        ? (existingVoice.banned_phrases as string[])
        : [],
    );

    const merged = {
      ...personal.json,
      voice_style_card: deepMerge(
        (personal.json.voice_style_card as Record<string, unknown>) ?? {},
        dropEmpty({
          default_register: analysis.default_register,
          sentence_length_distribution: analysis.sentence_length_distribution,
          paragraph_length: analysis.paragraph_length,
          opening_moves: analysis.opening_moves,
          closing_moves: analysis.closing_moves,
          punctuation_habits: analysis.punctuation_habits,
          signature_phrases: signaturePhrases,
          banned_phrases: bannedPhrases,
          hedge_level: analysis.hedge_level,
          first_person_stance: analysis.first_person_stance,
          cta_style: analysis.cta_style,
          emoji_usage: analysis.emoji_usage,
          hashtag_usage: analysis.hashtag_usage,
        }),
      ),
      communication_identity: deepMerge(
        (personal.json.communication_identity as Record<string, unknown>) ?? {},
        dropEmpty({
          sentence_rhythm: analysis.sentence_length_distribution,
          overused_phrases: analysis.signature_phrases,
          forbidden_phrases: analysis.banned_phrases,
        }),
      ),
      calibration: deepMerge(
        (personal.json.calibration as Record<string, unknown>) ?? {},
        {
          last_calibration_date: new Date().toISOString().slice(0, 10),
          preferred_version_notes: analysis.notes,
        },
      ),
    };

    const parsed = parseProfile("personal_profile", merged);
    if (parsed.ok) {
      await saveProfile(
        "personal_profile",
        parsed.data,
        "voice_corpus",
        identity,
      );
      updated.push("personal_profile");
    }
  }

  const brand = await getProfile("brand_voice", identity);
  if (brand) {
    const existingLanguage =
      (brand.json.language as Record<string, unknown>) ?? {};
    const brandRecurring = analysis.signature_phrases.filter(
      (phrase) =>
        samples.filter((sample) =>
          sample.content.toLowerCase().includes(phrase.toLowerCase()),
        ).length >= 2,
    );
    const brandSignature = cleanPhrases(
      brandRecurring,
      Array.isArray(existingLanguage.signature_phrases)
        ? (existingLanguage.signature_phrases as string[])
        : [],
    );
    const brandBanned = cleanPhrases(
      analysis.banned_phrases,
      Array.isArray(existingLanguage.banned_phrases)
        ? (existingLanguage.banned_phrases as string[])
        : [],
    );

    const merged = {
      ...brand.json,
      language: deepMerge(
        (brand.json.language as Record<string, unknown>) ?? {},
        dropEmpty({
          signature_phrases: brandSignature,
          banned_phrases: brandBanned,
          sentence_length_distribution: analysis.sentence_length_distribution,
          opening_patterns: analysis.opening_moves,
          closing_patterns: analysis.closing_moves,
        }),
      ),
      formatting: deepMerge(
        (brand.json.formatting as Record<string, unknown>) ?? {},
        dropEmpty({
          emoji_policy: analysis.emoji_usage,
          hashtag_policy: analysis.hashtag_usage,
        }),
      ),
    };

    const parsed = parseProfile("brand_voice", merged);
    if (parsed.ok) {
      await saveProfile("brand_voice", parsed.data, "voice_corpus", identity);
      updated.push("brand_voice");
    }
  }

  return { analysis, samples: samples.length, profilesUpdated: updated };
}
