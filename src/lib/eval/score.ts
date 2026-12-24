import { z } from "zod";
import type { Brief, Source } from "@/db/schema";
import { completeJson } from "@/lib/ai/provider";
import { recordLlmCall } from "@/lib/ai/ledger";
import { PURPOSE_POLICIES, type Channel, type Purpose } from "@/lib/policy/purposes";
import { renderBrand, renderBusiness, renderIcp, renderPersonal } from "@/lib/prompts/context";
import type { ProfileMap } from "@/lib/pipeline/brief";
import { CHANNEL_POLICIES } from "@/lib/policy/channels";

export const EVAL_DIMENSIONS = [
  "grounding",
  "voice",
  "purpose_fit",
  "platform_fit",
  "hook",
  "cta",
] as const;

export type EvalDimension = (typeof EVAL_DIMENSIONS)[number];

const scoreSchema = z.object({
  grounding: z.number().min(0).max(5),
  voice: z.number().min(0).max(5),
  purpose_fit: z.number().min(0).max(5),
  platform_fit: z.number().min(0).max(5),
  hook: z.number().min(0).max(5),
  cta: z.number().min(0).max(5),
  notes: z.string().max(600).default(""),
});

export type EvalScore = z.infer<typeof scoreSchema>;

export type ScoreInput = {
  content: string;
  source: Source;
  purpose: Purpose;
  channel: Channel;
  profiles: ProfileMap;
  brief?: Brief | null;
};

export async function scorePost(input: ScoreInput): Promise<{
  scores: EvalScore;
  model: string;
  costUsd: number;
}> {
  const policy = PURPOSE_POLICIES[input.purpose];
  const channel = CHANNEL_POLICIES[input.channel];

  const system = `You are a strict evaluator of social posts. Score six dimensions independently from 0 to 5.

Anchors:
5 = publishable as is, no edit needed.
4 = minor edits.
3 = competent but generic or with one notable weakness.
2 = significant edits required.
1 = fails the dimension.
0 = unusable.

Dimensions:
- grounding: are factual statements supported by the source? 5 = no invented fact, number, quote or client scene. 1 = fabricated evidence.
- voice: does it sound like this specific founder and brand, following the voice card? 5 = indistinguishable. 1 = generic marketing voice.
- purpose_fit: does it achieve the ${policy.label.toLowerCase()} objective for the stated audience stage? 5 = exactly. 1 = wrong stage or wrong move.
- platform_fit: does it respect ${channel.label} conventions and limits? 5 = native. 1 = wrong format.
- hook: does the first line create tension or specificity that stops the right reader? 5 = strong and specific. 1 = generic.
- cta: is there one credible action matching the stage? 5 = perfect. 1 = absent, multiple, or forbidden.

Context rules:
- The post is written for the ICP shown below. Connecting the source's principle to the ICP's domain is legitimate when the principle is preserved. Do not penalise the bridge itself; penalise a distorted principle or an invented fact.
- Grounding is judged against the full source below, not against the first paragraph.
- Do not reward length. Do not reward confidence. Penalise invented evidence heavily.

Return JSON with the six scores and a short "notes" string (max 60 words).`;

  const user = [
    "## VOICE",
    renderPersonal(input.profiles.personal),
    "",
    "## BRAND",
    renderBrand(input.profiles.brand, input.purpose),
    "",
    "## AUDIENCE",
    renderIcp(input.profiles.icp),
    "",
    "## BUSINESS",
    renderBusiness(input.profiles.business),
    "",
    input.brief
      ? [
          "## BRIEF",
          `Angle: ${input.brief.angle}`,
          `Claim: ${input.brief.coreClaim}`,
          `CTA: ${input.brief.cta}`,
          `Awareness: ${input.brief.awarenessLevel}`,
        ].join("\n")
      : "## BRIEF\nNone (baseline condition)",
    "",
    "## FULL SOURCE",
    `Title: ${input.source.title ?? "Untitled"}`,
    input.source.rawText.slice(0, 40_000),
    "",
    "## POST",
    input.content,
  ].join("\n");

  const result = await completeJson(
    scoreSchema,
    [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    { tier: "strong", temperature: 0, maxTokens: 1_500, thinking: "disabled" },
  );

  await recordLlmCall("eval_score", result.completion, {
    sourceId: input.source.id,
    purpose: input.purpose,
    baseline: input.brief ? input.brief.id : "no_brief",
  });

  return {
    scores: result.data,
    model: result.completion.model,
    costUsd: result.completion.usage.costUsd,
  };
}
