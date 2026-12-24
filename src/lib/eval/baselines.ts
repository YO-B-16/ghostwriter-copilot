import type { Source } from "@/db/schema";
import { complete } from "@/lib/ai/provider";
import { renderContext } from "@/lib/prompts/context";
import { CHANNEL_POLICIES } from "@/lib/policy/channels";
import { PURPOSE_POLICIES, type Channel, type Purpose } from "@/lib/policy/purposes";
import { buildBrief, type ProfileMap } from "@/lib/pipeline/brief";
import { draftVariants } from "@/lib/pipeline/draft";
import { generatePosts } from "@/lib/pipeline/run";

export const BASELINES = ["b0_naive", "b1_profiles", "b2_brief", "b3_full"] as const;
export type Baseline = (typeof BASELINES)[number];

export const BASELINE_LABELS: Record<Baseline, string> = {
  b0_naive: "B0 — naive prompt",
  b1_profiles: "B1 — profiles only",
  b2_brief: "B2 — profiles + brief",
  b3_full: "B3 — full pipeline",
};

export type BaselineResult = {
  content: string;
  model: string;
  costUsd: number;
  briefId: string | null;
  runId: string | null;
};

export type BaselineInput = {
  source: Source;
  purpose: Purpose;
  channel: Channel;
  profiles: ProfileMap;
};

const naiveSystem = `You are a ghostwriter. Write a social post from the source provided.
Return only the post, no preamble, no markdown headings.`;

const profileSystem = `You are a ghostwriter writing in a specific founder's voice.
Use the voice, audience and business context provided. Return only the post, no preamble.`;

function sourceExcerpt(source: Source): string {
  return `TITLE: ${source.title ?? "Untitled"}\n\n${source.rawText.slice(0, 8_000)}`;
}

export async function runBaseline(
  baseline: Baseline,
  input: BaselineInput,
): Promise<BaselineResult> {
  const { source, purpose, channel, profiles } = input;
  const policy = PURPOSE_POLICIES[purpose];
  const channelPolicy = CHANNEL_POLICIES[channel];

  if (baseline === "b0_naive") {
    const result = await complete(
      [
        { role: "system", content: naiveSystem },
        {
          role: "user",
          content: `Write a ${channelPolicy.label} post for a founder.\n\n${sourceExcerpt(source)}`,
        },
      ],
      { tier: "strong", temperature: 0.75, maxTokens: 4_000, thinking: "enabled" },
    );

    return {
      content: result.text.trim(),
      model: result.model,
      costUsd: result.usage.costUsd,
      briefId: null,
      runId: null,
    };
  }

  if (baseline === "b1_profiles") {
    const result = await complete(
      [
        { role: "system", content: profileSystem },
        {
          role: "user",
          content: [
            renderContext(profiles, purpose),
            "",
            `Write a ${channelPolicy.label} post (${policy.label}).`,
            "Return only the post.",
            "",
            sourceExcerpt(source),
          ].join("\n"),
        },
      ],
      { tier: "strong", temperature: 0.75, maxTokens: 4_000, thinking: "enabled" },
    );

    return {
      content: result.text.trim(),
      model: result.model,
      costUsd: result.usage.costUsd,
      briefId: null,
      runId: null,
    };
  }

  if (baseline === "b2_brief") {
    const built = await buildBrief({
      sourceId: source.id,
      purpose,
      channel,
    });
    const drafts = await draftVariants({
      brief: built.brief,
      profiles,
      selected: built.selected,
      count: 1,
    });

    const draft = drafts[0];
    return {
      content: draft.content,
      model: draft.model,
      costUsd: draft.costUsd,
      briefId: built.brief.id,
      runId: null,
    };
  }

  const result = await generatePosts({
    sourceId: source.id,
    purpose,
    channel,
    variants: 1,
  });

  const draft = result.results[0]?.draft;
  if (!draft) throw new Error("Full pipeline returned no draft.");

  return {
    content: draft.content,
    model: draft.model,
    costUsd: draft.costUsd,
    briefId: result.brief.id,
    runId: result.runId,
  };
}
