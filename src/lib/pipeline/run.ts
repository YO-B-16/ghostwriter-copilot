import { eq, sql } from "drizzle-orm";
import type { Brief, Draft } from "@/db/schema";
import { getDb } from "@/db/client";
import { llmCalls, runs, runSteps, sources } from "@/db/schema";
import type { Channel, Purpose } from "@/lib/policy/purposes";
import { buildBrief } from "./brief";
import { draftVariants, reviseDraft } from "./draft";
import type { GateContext } from "./gates";
import { evaluateDraft, persistGates } from "./evaluate";
import type { GateResult } from "./types";

export type GenerateInput = {
  sourceId: string;
  purpose: Purpose;
  channel: Channel;
  variants: number;
};

export type VariantResult = {
  draft: Draft;
  gates: GateResult[];
  revisedFrom: string | null;
};

export type GenerateResult = {
  runId: string;
  brief: Brief;
  results: VariantResult[];
};

export const MAX_VARIANTS = 5;
export const MAX_REVISIONS = 1;

const GATE_SEVERITY: Record<string, number> = {
  grounding: 3,
  claims_and_boundaries: 3,
  safety: 3,
  platform_fit: 2,
  purpose_fit: 1,
  voice: 1,
};

function failureWeight(gates: GateResult[]): number {
  return gates
    .filter((gate) => gate.verdict === "fail")
    .reduce((sum, gate) => sum + (GATE_SEVERITY[gate.gate] ?? 1), 0);
}

async function runUsage(runId: string) {
  const db = getDb();
  const [row] = await db
    .select({
      cost: sql<string>`coalesce(sum(${llmCalls.costUsd}), 0)`,
      prompt: sql<string>`coalesce(sum(${llmCalls.promptTokens}), 0)`,
      completion: sql<string>`coalesce(sum(${llmCalls.completionTokens}), 0)`,
      reasoning: sql<string>`coalesce(sum(${llmCalls.reasoningTokens}), 0)`,
      calls: sql<string>`count(*)`,
    })
    .from(llmCalls)
    .where(sql`${llmCalls.metadata}->>'runId' = ${runId}`);

  return {
    costUsd: Number(row?.cost ?? 0),
    promptTokens: Number(row?.prompt ?? 0),
    completionTokens: Number(row?.completion ?? 0),
    reasoningTokens: Number(row?.reasoning ?? 0),
    calls: Number(row?.calls ?? 0),
  };
}

export async function generatePosts(input: GenerateInput): Promise<GenerateResult> {
  const variants = Math.min(Math.max(input.variants, 1), MAX_VARIANTS);
  const db = getDb();

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.sourceId)) {
    throw new Error("Invalid source ID. Use an exact ID from list_sources.");
  }

  const [sourceExists] = await db
    .select({ id: sources.id })
    .from(sources)
    .where(eq(sources.id, input.sourceId))
    .limit(1);

  if (!sourceExists) {
    throw new Error("Source not found. Use an exact ID from list_sources.");
  }

  const [run] = await db
    .insert(runs)
    .values({
      sourceId: input.sourceId,
      purpose: input.purpose,
      channel: input.channel,
      variants,
      status: "running",
    })
    .returning();

  async function step<T>(
    name: string,
    fn: () => Promise<T>,
    summarize: (value: T) => Record<string, unknown>,
  ): Promise<T> {
    const startedAt = Date.now();
    const [row] = await db
      .insert(runSteps)
      .values({ runId: run.id, name, status: "running" })
      .returning();

    try {
      const value = await fn();
      await db
        .update(runSteps)
        .set({
          status: "succeeded",
          durationMs: Date.now() - startedAt,
          output: summarize(value),
        })
        .where(eq(runSteps.id, row.id));
      return value;
    } catch (error) {
      await db
        .update(runSteps)
        .set({
          status: "failed",
          durationMs: Date.now() - startedAt,
          error: error instanceof Error ? error.message : "unknown",
        })
        .where(eq(runSteps.id, row.id));
      throw error;
    }
  }

  try {
    const built = await step(
      "brief",
      () => buildBrief({ ...input, runId: run.id }),
      (value) => ({
        briefId: value.brief.id,
        atoms: value.selected.length,
        angle: value.brief.angle,
      }),
    );

    const { brief, profiles, selected, source } = built;

    const initial = await step(
      "draft",
      () =>
        draftVariants({
          brief,
          profiles,
          selected,
          count: variants,
          runId: run.id,
        }),
      (value) => ({ drafts: value.length }),
    );

    const gateContext = (draft: Draft): GateContext => ({
      brief,
      draft,
      profiles,
      atoms: selected.map(({ atom }) => atom),
      sourceText: source.rawText,
    });

    const evaluated = await step(
      "gates",
      () =>
        Promise.all(
          initial.map(async (draft) => {
            const gates = await evaluateDraft(gateContext(draft), { runId: run.id });
            await persistGates(draft.id, gates);
            return { draft, gates, revisedFrom: null as string | null };
          }),
        ),
      (value) => ({
        variants: value.length,
        failing: value.filter((item) =>
          item.gates.some((gate) => gate.verdict === "fail"),
        ).length,
      }),
    );

    const revised = await step(
      "revise",
      () =>
        Promise.all(
          evaluated.map(async (result) => {
            const failures = result.gates.filter(
              (gate) => gate.verdict === "fail",
            );
            if (failures.length === 0) return result;

            const issues = result.gates.flatMap((gate) => gate.issues);
            if (issues.length === 0) return result;

            try {
              const draft = await reviseDraft({
                draft: result.draft,
                issues,
                brief,
                profiles,
                selected,
                runId: run.id,
              });

              const gates = await evaluateDraft(gateContext(draft), { runId: run.id });
              await persistGates(draft.id, gates);

              // A revision that introduces worse failures is rejected: keeping
              // the original is safer than shipping invented evidence.
              if (failureWeight(gates) >= failureWeight(result.gates)) {
                return {
                  ...result,
                  gates: result.gates.map((gate) =>
                    gate.verdict === "fail"
                      ? {
                          ...gate,
                          issues: [
                            ...gate.issues,
                            "Automatic revision was rejected because it introduced equal or worse gate failures.",
                          ],
                        }
                      : gate,
                  ),
                };
              }

              return { draft, gates, revisedFrom: result.draft.id };
            } catch (error) {
              const message =
                error instanceof Error ? error.message : "unknown revision error";
              const gates = result.gates.map((gate) =>
                gate.verdict === "fail"
                  ? {
                      ...gate,
                      issues: [
                        ...gate.issues,
                        `Automatic revision failed: ${message}`,
                      ],
                    }
                  : gate,
              );
              return { ...result, gates };
            }
          }),
        ),
      (value) => ({
        revised: value.filter((item) => item.revisedFrom !== null).length,
      }),
    );

    const usage = await runUsage(run.id);

    await db
      .update(runs)
      .set({
        status: "succeeded",
        finishedAt: new Date(),
        briefId: brief.id,
        costUsd: usage.costUsd,
        metadata: usage,
      })
      .where(eq(runs.id, run.id));

    return { runId: run.id, brief, results: revised };
  } catch (error) {
    await db
      .update(runs)
      .set({
        status: "failed",
        finishedAt: new Date(),
        error: error instanceof Error ? error.message : "unknown",
      })
      .where(eq(runs.id, run.id));
    throw error;
  }
}
