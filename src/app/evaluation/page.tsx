import { asc, desc, eq, inArray } from "drizzle-orm";
import { AppShell } from "@/components/app-shell";
import { PageHeader, Panel } from "@/components/page-header";
import { getDb } from "@/db/client";
import { evalCases, evalScores, sources } from "@/db/schema";
import { getActiveIdentityId } from "@/lib/identity/service";
import { BASELINES, BASELINE_LABELS, type Baseline } from "@/lib/eval/baselines";
import { EVAL_DIMENSIONS } from "@/lib/eval/score";

export const dynamic = "force-dynamic";

const DIMENSION_LABELS: Record<string, string> = {
  grounding: "Grounding",
  voice: "Voice",
  purpose_fit: "Purpose",
  platform_fit: "Platform",
  hook: "Hook",
  cta: "CTA",
};

export default async function EvaluationPage() {
  const db = getDb();

  let cases: Array<typeof evalCases.$inferSelect> = [];
  let scores: Array<typeof evalScores.$inferSelect> = [];
  let batch: string | null = null;
  let error: string | null = null;

  try {
    const identityId = await getActiveIdentityId();
    const [latest] = await db
      .select({ batch: evalCases.batch })
      .from(evalCases)
      .innerJoin(sources, eq(evalCases.sourceId, sources.id))
      .where(eq(sources.identityId, identityId))
      .orderBy(desc(evalCases.createdAt))
      .limit(1);

    batch = latest?.batch ?? null;

    if (batch) {
      cases = await db
        .select({ evalCase: evalCases })
        .from(evalCases)
        .innerJoin(sources, eq(evalCases.sourceId, sources.id))
        .where(eq(evalCases.batch, batch))
        .orderBy(asc(evalCases.createdAt))
        .then((rows) => rows.map((row) => row.evalCase));

      if (cases.length > 0) {
        scores = await db
          .select()
          .from(evalScores)
          .where(
            inArray(
              evalScores.caseId,
              cases.map((item) => item.id),
            ),
          );
      }
    }
  } catch (caught) {
    error = caught instanceof Error ? caught.message : "Unknown error";
  }

  const byCase = new Map<string, Map<string, number>>();
  for (const score of scores) {
    const dimensions = byCase.get(score.caseId) ?? new Map<string, number>();
    dimensions.set(score.dimension, score.score);
    byCase.set(score.caseId, dimensions);
  }

  const baselinesPresent = BASELINES.filter((baseline) =>
    cases.some((item) => item.baseline === baseline),
  );

  const averages = baselinesPresent.map((baseline) => {
    const rows = cases.filter((item) => item.baseline === baseline);
    const values = EVAL_DIMENSIONS.map((dimension) => {
      const list = rows
        .map((row) => byCase.get(row.id)?.get(dimension))
        .filter((value): value is number => typeof value === "number");
      return list.length
        ? list.reduce((sum, value) => sum + value, 0) / list.length
        : null;
    });
    const present = values.filter((value): value is number => value !== null);
    const overall = present.length
      ? present.reduce((sum, value) => sum + value, 0) / present.length
      : null;

    return { baseline, values, overall, count: rows.length };
  });

  return (
    <AppShell>
      <PageHeader
        title="Evaluation"
        description="Baseline comparison on the same source, purpose and channel. Scores are produced by an LLM judge and are not yet calibrated against human ratings."
      />

      {error ? (
        <div className="mb-6 rounded-lg border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
          {error}
        </div>
      ) : null}

      {cases.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line bg-panel/40 px-6 py-12 text-center">
          <p className="text-sm font-medium">No evaluation batch yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            Run the harness from the terminal. It generates the same source under
            each baseline, scores six dimensions, and stores the batch.
          </p>
          <code className="mx-auto mt-4 block w-fit rounded-md bg-panel-2 px-3 py-2 font-mono text-xs text-muted">
            npm run eval -- --purpose=attract --baselines=b0_naive,b1_profiles,b2_brief,b3_full --limit=1
          </code>
        </div>
      ) : (
        <div className="space-y-6">
          <Panel className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <h2 className="text-sm font-semibold">Averages by baseline</h2>
              <span className="font-mono text-[11px] text-muted">
                batch {batch?.slice(0, 16).replace("T", " ")}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-[11px] uppercase tracking-wider text-muted">
                    <th className="px-5 py-2 font-medium">Baseline</th>
                    <th className="px-3 py-2 font-medium">n</th>
                    {EVAL_DIMENSIONS.map((dimension) => (
                      <th key={dimension} className="px-3 py-2 font-medium">
                        {DIMENSION_LABELS[dimension]}
                      </th>
                    ))}
                    <th className="px-5 py-2 font-medium">Overall</th>
                  </tr>
                </thead>
                <tbody>
                  {averages.map((row) => (
                    <tr key={row.baseline} className="border-b border-line/60 last:border-0">
                      <td className="px-5 py-3">
                        {BASELINE_LABELS[row.baseline as Baseline]}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs text-muted">
                        {row.count}
                      </td>
                      {row.values.map((value, index) => (
                        <td key={EVAL_DIMENSIONS[index]} className="px-3 py-3 font-mono text-xs">
                          {value === null ? "—" : value.toFixed(2)}
                        </td>
                      ))}
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-panel-2">
                            <div
                              className="h-full rounded-full bg-accent"
                              style={{ width: `${((row.overall ?? 0) / 5) * 100}%` }}
                            />
                          </div>
                          <span className="font-mono text-xs">
                            {row.overall === null ? "—" : row.overall.toFixed(2)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold">Cases in this batch</h2>
            {cases.map((item) => {
              const dimensions = byCase.get(item.id) ?? new Map<string, number>();
              return (
                <Panel key={item.id} className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium">
                        {BASELINE_LABELS[item.baseline as Baseline]}
                      </p>
                      <p className="text-xs text-muted">
                        {item.purpose} · {item.channel} · {item.model ?? "—"} · $
                        {item.costUsd.toFixed(4)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {EVAL_DIMENSIONS.map((dimension) => (
                        <span
                          key={dimension}
                          className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted"
                        >
                          {DIMENSION_LABELS[dimension]}{" "}
                          <span className="text-ink">
                            {dimensions.get(dimension) ?? "—"}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>

                  {item.notes ? (
                    <p className="mt-3 text-xs italic text-muted">{item.notes}</p>
                  ) : null}

                  <details className="mt-3">
                    <summary className="cursor-pointer text-xs text-accent">
                      Show post
                    </summary>
                    <div className="mt-2 whitespace-pre-wrap rounded-md bg-panel-2 p-3 text-sm leading-relaxed">
                      {item.content}
                    </div>
                  </details>
                </Panel>
              );
            })}
          </div>
        </div>
      )}
    </AppShell>
  );
}
