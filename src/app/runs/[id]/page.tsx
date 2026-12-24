import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { asc, eq, inArray } from "drizzle-orm";
import { AppShell } from "@/components/app-shell";
import { PageHeader, Panel } from "@/components/page-header";
import { DraftReview } from "@/components/draft-review";
import { PROFILE_LABELS, type ProfileType } from "@/lib/schemas/profiles";
import { getActiveIdentityId } from "@/lib/identity/service";
import { getDb } from "@/db/client";
import {
  briefs,
  drafts,
  qaReviews,
  runs,
  runSteps,
  sources,
} from "@/db/schema";

export const dynamic = "force-dynamic";


export default async function RunDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = getDb();

  const [run] = await db.select().from(runs).where(eq(runs.id, id)).limit(1);
  if (!run) notFound();

  const steps = await db
    .select()
    .from(runSteps)
    .where(eq(runSteps.runId, id))
    .orderBy(asc(runSteps.createdAt));

  const identityId = await getActiveIdentityId();
  const [source] = run.sourceId
    ? await db
        .select()
        .from(sources)
        .where(eq(sources.id, run.sourceId))
        .limit(1)
    : [];

  if (source && source.identityId !== identityId) notFound();

  const [brief] = run.briefId
    ? await db.select().from(briefs).where(eq(briefs.id, run.briefId)).limit(1)
    : [];

  const draftRows = brief
    ? await db
        .select()
        .from(drafts)
        .where(eq(drafts.briefId, brief.id))
        .orderBy(asc(drafts.variant), asc(drafts.revision))
    : [];

  const reviews = draftRows.length
    ? await db
        .select()
        .from(qaReviews)
        .where(
          inArray(
            qaReviews.draftId,
            draftRows.map((draft) => draft.id),
          ),
        )
        .orderBy(asc(qaReviews.createdAt))
    : [];

  const reviewsByDraft = new Map<string, typeof reviews>();
  for (const review of reviews) {
    const list = reviewsByDraft.get(review.draftId) ?? [];
    list.push(review);
    reviewsByDraft.set(review.draftId, list);
  }

  const draftsByVariant = new Map<number, typeof draftRows>();
  for (const draft of draftRows) {
    const list = draftsByVariant.get(draft.variant) ?? [];
    list.push(draft);
    draftsByVariant.set(draft.variant, list);
  }

  const latestByVariant = [...draftsByVariant.entries()]
    .map(([variant, list]) => {
      const sorted = [...list].sort((a, b) => a.revision - b.revision);
      return {
        variant,
        latest: sorted[sorted.length - 1],
        history: sorted.slice(0, -1),
      };
    })
    .sort((a, b) => a.variant - b.variant);

  const usage = (run.metadata ?? {}) as {
    promptTokens?: number;
    completionTokens?: number;
    reasoningTokens?: number;
    calls?: number;
  };

  return (
    <AppShell>
      <Link
        href="/runs"
        className="mb-4 inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink"
      >
        <ArrowLeft className="size-3.5" /> All runs
      </Link>

      <PageHeader
        title={source?.title ?? "Run"}
        description={`${run.status} · ${run.purpose ?? "—"} · ${run.channel ?? "—"} · ${run.variants} variant${run.variants === 1 ? "" : "s"}`}
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Panel className="p-5">
            <h2 className="text-sm font-semibold">Steps</h2>
            <ol className="mt-4 space-y-3">
              {steps.map((step, index) => (
                <li key={step.id} className="relative flex gap-3 pb-4 last:pb-0">
                  {index < steps.length - 1 ? (
                    <span className="absolute left-[11px] top-6 h-full w-px bg-line" />
                  ) : null}
                  <span
                    className={`relative z-10 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-[10px] font-mono ${
                      step.status === "succeeded"
                        ? "border-ok/40 bg-ok/10 text-ok"
                        : step.status === "failed"
                          ? "border-bad/40 bg-bad/10 text-bad"
                          : "border-line bg-panel-2 text-muted"
                    }`}
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-medium">{step.name}</p>
                      <p className="font-mono text-[11px] text-muted">
                        {step.durationMs !== null ? `${step.durationMs}ms` : "—"}
                      </p>
                    </div>
                    {step.error ? (
                      <p className="mt-1 text-xs text-bad">{step.error}</p>
                    ) : null}
                    {step.output ? (
                      <pre className="mt-2 overflow-x-auto rounded-md bg-panel-2 p-2 font-mono text-[11px] leading-relaxed text-muted">
                        {JSON.stringify(step.output, null, 1)}
                      </pre>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </Panel>

          {brief ? (
            <Panel className="p-5">
              <h2 className="text-sm font-semibold">Brief</h2>
              <dl className="mt-3 space-y-2 text-sm">
                <div>
                  <dt className="text-xs text-muted">Angle</dt>
                  <dd>{brief.angle}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Core claim</dt>
                  <dd>{brief.coreClaim}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">CTA</dt>
                  <dd>{brief.cta}</dd>
                </div>
              </dl>
              {brief.profilesUsed.length > 0 ? (
                <div className="mt-4 border-t border-line pt-3">
                  <p className="text-xs text-muted">Context used</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {brief.profilesUsed.map((profile) => (
                      <span
                        key={profile.type}
                        className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted"
                      >
                        {PROFILE_LABELS[profile.type as ProfileType] ?? profile.type} v
                        {profile.version} · {profile.completeness}%
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </Panel>
          ) : null}

          {latestByVariant.map(({ latest, history, variant }) => {
            const gateViews = (reviewsByDraft.get(latest.id) ?? []).map((review) => ({
              gate: review.gate,
              verdict: review.verdict,
              score: review.score,
              issues: review.issues,
            }));

            return (
              <div key={variant} className="space-y-3">
                <DraftReview
                  draft={{
                    id: latest.id,
                    variant: latest.variant,
                    revision: latest.revision,
                    content: latest.content,
                    status: latest.status,
                    model: latest.model,
                  }}
                  gates={gateViews}
                  runId={run.id}
                />

                {history.length > 0 ? (
                  <details className="rounded-lg border border-line bg-panel p-4">
                    <summary className="cursor-pointer text-xs text-muted">
                      Earlier revisions ({history.length})
                    </summary>
                    <ul className="mt-3 space-y-2">
                      {history.map((item) => (
                        <li key={item.id} className="rounded-md bg-panel-2 p-2">
                          <p className="text-[11px] text-muted">
                            Revision {item.revision} · {item.status} · {item.model} ·{" "}
                            {item.content.length} chars
                          </p>
                          <p className="mt-1 line-clamp-2 text-xs text-muted">
                            {item.content}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : null}
              </div>
            );
          })}
        </div>

        <div className="space-y-4">
          <Panel className="p-5">
            <h2 className="text-sm font-semibold">Usage</h2>
            <dl className="mt-3 space-y-2 text-xs">
              {[
                ["Status", run.status],
                ["Started", run.startedAt.toISOString().slice(0, 16).replace("T", " ")],
                [
                  "Duration",
                  run.finishedAt
                    ? `${Math.round((run.finishedAt.getTime() - run.startedAt.getTime()) / 1000)}s`
                    : "—",
                ],
                ["Model calls", usage.calls ?? "—"],
                ["Prompt tokens", usage.promptTokens?.toLocaleString() ?? "—"],
                ["Completion tokens", usage.completionTokens?.toLocaleString() ?? "—"],
                ["Reasoning tokens", usage.reasoningTokens?.toLocaleString() ?? "—"],
                ["Cost", `$${run.costUsd.toFixed(4)}`],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3">
                  <dt className="text-muted">{label}</dt>
                  <dd className="font-mono">{value}</dd>
                </div>
              ))}
            </dl>
          </Panel>

          {source ? (
            <Panel className="p-5">
              <h2 className="text-sm font-semibold">Source</h2>
              <Link
                href={`/sources/${source.id}`}
                className="mt-2 block truncate text-xs text-accent hover:underline"
              >
                {source.title ?? "Untitled"}
              </Link>
              <p className="mt-1 text-xs text-muted">
                {source.wordCount.toLocaleString()} words ·{" "}
                {source.extractionMethod.replaceAll("_", " ")}
              </p>
            </Panel>
          ) : null}
        </div>
      </div>
    </AppShell>
  );
}
