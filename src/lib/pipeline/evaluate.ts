import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { qaReviews } from "@/db/schema";
import {
  checkAntiSlop,
  checkVoiceRules,
  runDeterministicGates,
  type GateContext,
} from "./gates";
import { judgeDraft } from "./judge";
import type { GateResult } from "./types";

/**
 * Runs all six gates for a draft. Deterministic gates always run; the LLM
 * judge degrades to a warning if the provider is unavailable.
 */
export async function evaluateDraft(
  context: GateContext,
  options: { runId?: string } = {},
): Promise<GateResult[]> {
  const deterministic = runDeterministicGates(context);
  const voiceIssues = [...checkVoiceRules(context), ...checkAntiSlop(context)];
  const judged = await judgeDraft({
    draft: context.draft,
    brief: context.brief,
    profiles: context.profiles,
    runId: options.runId,
  });

  const merged = judged.map((gate) =>
    gate.gate === "voice" && voiceIssues.length > 0
      ? {
          ...gate,
          verdict: "fail" as const,
          issues: [...voiceIssues, ...gate.issues],
        }
      : gate,
  );

  return [...deterministic, ...merged];
}

export async function persistGates(
  draftId: string,
  gates: GateResult[],
  options: { replace?: boolean } = {},
): Promise<void> {
  const db = getDb();
  if (options.replace) {
    await db.delete(qaReviews).where(eq(qaReviews.draftId, draftId));
  }
  if (gates.length === 0) return;
  await db.insert(qaReviews).values(
    gates.map((gate) => ({
      draftId,
      gate: gate.gate,
      verdict: gate.verdict,
      score: gate.score ?? null,
      issues: gate.issues,
      details: gate.details ?? {},
    })),
  );
}
