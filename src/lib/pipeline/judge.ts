import { z } from "zod";
import type { Brief, Draft } from "@/db/schema";
import { completeJson } from "@/lib/ai/provider";
import { recordLlmCall } from "@/lib/ai/ledger";
import { PURPOSE_POLICIES, type Purpose } from "@/lib/policy/purposes";
import { renderBrand, renderPersonal } from "@/lib/prompts/context";
import type { ProfileMap } from "./brief";
import type { GateResult } from "./types";

const judgementSchema = z.object({
  score: z.number().min(0).max(1),
  verdict: z.enum(["pass", "warn", "fail"]),
  issues: z.array(z.string()).max(8).default([]),
});

const schema = z.object({
  purpose: judgementSchema,
  voice: judgementSchema,
});

const SUSPENDED = {
  purpose_fit: "The purpose judge is unavailable; purpose fit was not verified.",
  voice: "The voice judge is unavailable; voice fidelity was not verified.",
} as const;

function verdictFromScore(score: number): "pass" | "warn" | "fail" {
  if (score < 0.5) return "fail";
  if (score < 0.65) return "warn";
  return "pass";
}

const RANK = { pass: 0, warn: 1, fail: 2 } as const;

function combine(
  modelVerdict: "pass" | "warn" | "fail",
  score: number,
): "pass" | "warn" | "fail" {
  const fromScore = verdictFromScore(score);
  return RANK[modelVerdict] >= RANK[fromScore] ? modelVerdict : fromScore;
}

/**
 * One call scores both purpose fit and voice. A same-model judge is a weak
 * evaluator; the report treats these scores as a screening signal, not a
 * measurement, and calibrates them against human ratings.
 */
export async function judgeDraft(input: {
  draft: Draft;
  brief: Brief;
  profiles: ProfileMap;
  runId?: string;
}): Promise<GateResult[]> {
  const { draft, brief, profiles, runId } = input;
  const purpose = brief.purpose as Purpose;
  const policy = PURPOSE_POLICIES[purpose];

  const system = `You are a strict editor. You score a social post on two independent dimensions.

PURPOSE FIT — does the post achieve this objective?
Objective: ${policy.objective}
Audience state: ${policy.audienceState}
Offer mention: ${policy.offerMention} (max ${policy.maxOfferMentions})
Allowed CTA: ${policy.allowedCtas.join("; ")}
Forbidden CTA: ${policy.forbiddenCtas.join("; ")}
Required structure: ${policy.structure.join(" → ")}
Forbidden moves: ${policy.forbiddenMoves.join("; ")}

VOICE FIT — does the post sound like this specific person and brand?
Use the VOICE and BRAND blocks. Penalise banned phrases, generic marketing language, wrong sentence rhythm, wrong opening pattern, and any register mismatch.

Scoring:
- 0.85–1.0: publishable without edits.
- 0.65–0.85: minor edits.
- 0.5–0.65: significant edits.
- below 0.5: wrong.

Rules for issues:
- List only defects, never what works.
- Maximum 3 issues per dimension, each under 20 words, written as an instruction.
- Do not penalise the absence of evidence the source does not contain (a client case, a statistic). Judge whether the post uses what it has.
- Signature phrases listed in the voice card are intentional. Never flag them as generic.
- Flag clichés and generic transitions as voice defects.
- A generic-but-competent post is not a pass on voice.
- For a convert post, an offer from the business block (scope, price, disqualification) counts as proof. Do not demand a client case the source does not contain.

Return JSON: { "purpose": { "score", "verdict", "issues" }, "voice": { "score", "verdict", "issues" } }`;

  const user = [
    "## VOICE",
    renderPersonal(profiles.personal),
    "",
    "## BRAND",
    renderBrand(profiles.brand, purpose),
    "",
    "## BRIEF",
    `Angle: ${brief.angle}`,
    `Core claim: ${brief.coreClaim}`,
    `CTA: ${brief.cta}`,
    `Awareness: ${brief.awarenessLevel}`,
    "",
    "## POST",
    draft.content,
  ].join("\n");

  try {
    const result = await completeJson(
      schema,
      [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      { tier: "strong", temperature: 0.1, maxTokens: 2_500, thinking: "disabled" },
    );

    await recordLlmCall("judge", result.completion, { runId, draftId: draft.id });

    return [
      {
        gate: "purpose_fit",
        verdict: combine(result.data.purpose.verdict, result.data.purpose.score),
        score: result.data.purpose.score,
        issues: result.data.purpose.issues,
        details: { source: "llm_judge" },
      },
      {
        gate: "voice",
        verdict: combine(result.data.voice.verdict, result.data.voice.score),
        score: result.data.voice.score,
        issues: result.data.voice.issues,
        details: { source: "llm_judge" },
      },
    ];
  } catch (error) {
    return [
      {
        gate: "purpose_fit",
        verdict: "warn",
        issues: [SUSPENDED.purpose_fit, error instanceof Error ? error.message : ""],
      },
      {
        gate: "voice",
        verdict: "warn",
        issues: [SUSPENDED.voice],
      },
    ];
  }
}
