import { z } from "zod";
import { getDb } from "@/db/client";
import { drafts, type Brief, type Draft } from "@/db/schema";
import { completeJson } from "@/lib/ai/provider";
import { getActiveIdentityId } from "@/lib/identity/service";
import {
  getVoiceSamplesForPrompt,
  renderExemplars,
} from "@/lib/voice/service";
import { recordLlmCall } from "@/lib/ai/ledger";
import { renderContext } from "@/lib/prompts/context";
import { CHANNEL_POLICIES } from "@/lib/policy/channels";
import { PURPOSE_POLICIES, type Channel, type Purpose } from "@/lib/policy/purposes";
import type { SelectedAtom } from "./select";
import type { ProfileMap } from "./brief";

const draftSchema = z.object({
  variants: z
    .array(
      z.object({
        content: z.string().min(80).max(6_000),
        angle: z.string().min(3).max(300),
        claims: z
          .array(
            z.object({
              text: z.string().min(3).max(400),
              atomIds: z.array(z.string()).max(4).default([]),
            }),
          )
          .max(24)
          .default([]),
      }),
    )
    .min(1)
    .max(5),
});

export type DraftVariant = z.infer<typeof draftSchema>["variants"][number];

function renderAtoms(atoms: SelectedAtom[]): string {
  return atoms
    .map(({ atom }) => {
      const quote = atom.quote ? `\n  quote: "${atom.quote}"` : "";
      return `[${atom.id}] ${atom.type.toUpperCase()}\n  ${atom.text}${quote}`;
    })
    .join("\n\n");
}

export type DraftInput = {
  brief: Brief;
  profiles: ProfileMap;
  selected: SelectedAtom[];
  count: number;
  runId?: string;
};

export async function draftVariants(input: DraftInput): Promise<Draft[]> {
  const { brief, profiles, selected, count, runId } = input;
  const purpose = brief.purpose as Purpose;
  const channel = brief.channel as Channel;
  const policy = PURPOSE_POLICIES[purpose];
  const channelPolicy = CHANNEL_POLICIES[channel];

  const system = `You are the founder's ghostwriter. You write in their voice, not in a generic marketing voice.

NON-NEGOTIABLE RULES
1. Truth: every factual claim must be supported by one of the provided atoms. Never invent a number, client, result, or quote. Never write a first-person client scene, a specific week, or a named person unless an atom contains it. "A client showed me last week", "last month I watched", "recently I spoke to" are fabrications unless they are in the atoms. If the atoms do not support a point, omit the point.
2. Voice: follow the VOICE block exactly. Never use a banned phrase. Match the sentence rhythm and the opening pattern.
3. Purpose: ${policy.label}. ${policy.objective}
   Offer mention: ${policy.offerMention} (max ${policy.maxOfferMentions}).
   Allowed CTA: ${policy.allowedCtas.join("; ")}.
   Forbidden CTA: ${policy.forbiddenCtas.join("; ")}.
   Forbidden moves: ${policy.forbiddenMoves.join("; ")}.
4. Structure: ${policy.structure.join(" → ")}.
5. Channel: ${channelPolicy.label}. Max ${channelPolicy.maxChars} characters, hook under ${channelPolicy.hookMaxChars}. Max ${channelPolicy.maxHashtags} hashtags, ${channelPolicy.maxLinks} link(s). ${channelPolicy.lineBreakGuidance}
   If the VOICE block says hashtags are "None", write zero hashtags. If it says emoji are "None", write zero emoji. Channel limits are ceilings, not targets.
6. First line must work as a standalone post. No throat-clearing.
7. For convert posts, name a real offer and its real price from the BUSINESS block. Never invent an offer, a price, a guarantee or availability.

ANTI-SLOP
- Every paragraph must carry a specific fact, number, name or mechanism from the atoms.
- If a sentence could appear in a post about any topic, delete it.
- Never use: "in today's world", "here's the thing", "at the end of the day", "that tells you something", "let that sink in", "read that again", "the bottom line is", "game changer", "level up", "crush it", "unlock the power", "secret sauce".
- No recap paragraphs. Do not explain the metaphor.

OUTPUT
Return JSON: { "variants": [ { "content", "angle", "claims": [ { "text", "atomIds" } ] } ] }
- "claims" lists factual assertions only, with the atom IDs supporting each.
- A factual assertion is a statement about what happened, what is true in the world, what research found, or what a number means. Every such statement in the post must appear in "claims".
- Advice, opinions, metaphors and signature phrases are not claims.
- If you cannot support a factual assertion with an atom, remove it from the post.
- Write exactly ${count} distinct variants. Same core claim, different angles or openings.
- No markdown headings. No bold. No emoji unless the voice explicitly allows it.`;

  const identityId = await getActiveIdentityId();
  const exemplars = await getVoiceSamplesForPrompt(identityId, channel, 4);

  const user = [
    renderContext(profiles, purpose),
    "",
    "## BRIEF",
    `Angle: ${brief.angle}`,
    `Core claim: ${brief.coreClaim}`,
    `ICP segment: ${brief.icpSegment}`,
    `Awareness: ${brief.awarenessLevel}`,
    `CTA: ${brief.cta}`,
    "",
    "## ATOMS (the only permitted evidence)",
    renderAtoms(selected),
    "",
    "## VOICE EXEMPLARS (match rhythm and vocabulary; never reuse their content)",
    renderExemplars(exemplars) || "None yet. Follow the voice card.",
  ].join("\n");

  const result = await completeJson(
    draftSchema,
    [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    {
      tier: "strong",
      temperature: 0.75,
      maxTokens: 8_000,
      thinking: "enabled",
    },
  );

  await recordLlmCall("draft", result.completion, {
    runId,
    briefId: brief.id,
    variants: result.data.variants.length,
  });

  const rows = await getDb()
    .insert(drafts)
    .values(
      result.data.variants.slice(0, count).map((variant, index) => ({
        briefId: brief.id,
        variant: index + 1,
        content: variant.content.trim(),
        claims: variant.claims,
        model: result.completion.model,
        promptTokens: result.completion.usage.promptTokens,
        completionTokens: result.completion.usage.completionTokens,
        costUsd: result.completion.usage.costUsd,
        latencyMs: result.completion.latencyMs,
        revision: 0,
      })),
    )
    .returning();

  return rows;
}

export async function reviseDraft(input: {
  draft: Draft;
  issues: string[];
  brief: Brief;
  profiles: ProfileMap;
  selected: SelectedAtom[];
  runId?: string;
}): Promise<Draft> {
  const { draft, issues, brief, profiles, selected, runId } = input;
  const purpose = brief.purpose as Purpose;

  const system = `You are revising a social post that failed quality gates.

Fix only the listed issues. Do not change the core claim. Do not add new facts. Keep the voice.

If an issue says a claim is unsupported, remove that claim or replace it with a point the atoms actually support. Never add a new scene, time reference, person, quotation, number, or date. A revision that invents less but still invents will be rejected.

"claims" lists factual assertions only, with the atom IDs supporting each. Do not list opinions, advice, metaphors or signature phrases.

Return JSON: { "content", "angle", "claims": [ { "text", "atomIds" } ] }`;

  const identityId = await getActiveIdentityId();
  const exemplars = await getVoiceSamplesForPrompt(
    identityId,
    brief.channel,
    4,
  );

  const user = [
    renderContext(profiles, purpose),
    "",
    "VOICE EXEMPLARS (match rhythm and vocabulary; never reuse content):",
    renderExemplars(exemplars) || "None yet.",
    "",
    `BRIEF ANGLE: ${brief.angle}`,
    `CORE CLAIM: ${brief.coreClaim}`,
    `CTA: ${brief.cta}`,
    "",
    "ATOMS:",
    renderAtoms(selected),
    "",
    "CURRENT POST:",
    draft.content,
    "",
    "ISSUES TO FIX:",
    issues.map((issue, index) => `${index + 1}. ${issue}`).join("\n"),
  ].join("\n");

  const schema = z.object({
    content: z.string().min(80).max(6_000),
    angle: z.string().min(3).max(300),
    claims: z
      .array(
        z.object({
          text: z.string().min(3).max(400),
          atomIds: z.array(z.string()).max(4).default([]),
        }),
      )
      .max(24)
      .default([]),
  });

  const result = await completeJson(
    schema,
    [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    { tier: "strong", temperature: 0.4, maxTokens: 4_000, thinking: "disabled" },
  );

  await recordLlmCall("revise", result.completion, {
    runId,
    draftId: draft.id,
    issues: issues.length,
  });

  const [created] = await getDb()
    .insert(drafts)
    .values({
      briefId: draft.briefId,
      variant: draft.variant,
      content: result.data.content.trim(),
      claims: result.data.claims,
      model: result.completion.model,
      promptTokens: result.completion.usage.promptTokens,
      completionTokens: result.completion.usage.completionTokens,
      costUsd: result.completion.usage.costUsd,
      latencyMs: result.completion.latencyMs,
      parentDraftId: draft.id,
      revision: draft.revision + 1,
    })
    .returning();

  return created;
}
