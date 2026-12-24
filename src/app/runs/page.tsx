import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { ArrowRight, CircleDashed, CircleCheck, CircleX } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader, Panel } from "@/components/page-header";
import { getDb } from "@/db/client";
import { runs, sources } from "@/db/schema";
import { getActiveIdentityId } from "@/lib/identity/service";

export const dynamic = "force-dynamic";

export default async function RunsPage() {
  let rows: Array<{
    id: string;
    status: string;
    purpose: string | null;
    channel: string | null;
    variants: number;
    costUsd: number;
    startedAt: Date;
    finishedAt: Date | null;
    sourceTitle: string | null;
  }> = [];
  let error: string | null = null;

  try {
    const identityId = await getActiveIdentityId();
    rows = await getDb()
      .select({
        id: runs.id,
        status: runs.status,
        purpose: runs.purpose,
        channel: runs.channel,
        variants: runs.variants,
        costUsd: runs.costUsd,
        startedAt: runs.startedAt,
        finishedAt: runs.finishedAt,
        sourceTitle: sources.title,
      })
      .from(runs)
      .innerJoin(sources, eq(runs.sourceId, sources.id))
      .where(eq(sources.identityId, identityId))
      .orderBy(desc(runs.startedAt))
      .limit(50);
  } catch (caught) {
    error = caught instanceof Error ? caught.message : "Unknown error";
  }

  return (
    <AppShell>
      <PageHeader
        title="Runs"
        description="Every generation is persisted step by step with timing, status, tokens and cost. A failed step is inspectable rather than lost."
      />

      {error ? (
        <div className="mb-6 rounded-lg border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
          {error}
        </div>
      ) : null}

      {rows.length === 0 && !error ? (
        <div className="rounded-lg border border-dashed border-line bg-panel/40 px-6 py-12 text-center">
          <p className="text-sm font-medium">No runs yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
            Generate a post from the Generate page. Each run records brief,
            draft, gates and revision steps.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((run) => {
            const duration = run.finishedAt
              ? Math.round(
                  (run.finishedAt.getTime() - run.startedAt.getTime()) / 1000,
                )
              : null;

            return (
              <Link key={run.id} href={`/runs/${run.id}`} className="group block">
                <Panel className="p-4 transition-colors group-hover:border-accent/40">
                  <div className="flex items-center gap-4">
                    {run.status === "succeeded" ? (
                      <CircleCheck className="size-4 shrink-0 text-ok" />
                    ) : run.status === "failed" ? (
                      <CircleX className="size-4 shrink-0 text-bad" />
                    ) : (
                      <CircleDashed className="size-4 shrink-0 text-warn" />
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {run.sourceTitle ?? "Unknown source"}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {run.purpose ?? "—"} · {run.channel ?? "—"} ·{" "}
                        {run.variants} variant{run.variants === 1 ? "" : "s"} ·{" "}
                        {run.startedAt.toISOString().slice(0, 16).replace("T", " ")}
                      </p>
                    </div>

                    <div className="hidden shrink-0 text-right text-xs text-muted sm:block">
                      <p>{duration !== null ? `${duration}s` : "running"}</p>
                      <p className="font-mono">${run.costUsd.toFixed(4)}</p>
                    </div>

                    <ArrowRight className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
                  </div>
                </Panel>
              </Link>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
