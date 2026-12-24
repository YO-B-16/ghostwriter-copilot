import Link from "next/link";
import { ArrowRight, FileText, Link2, Video } from "lucide-react";
import { desc, eq } from "drizzle-orm";
import { AppShell } from "@/components/app-shell";
import { PageHeader, Panel } from "@/components/page-header";
import { SourceIngestForm } from "@/components/source-ingest-form";
import { getDb } from "@/db/client";
import { sources } from "@/db/schema";
import { getActiveIdentityId } from "@/lib/identity/service";

export const dynamic = "force-dynamic";

const KIND_ICON = {
  paste: FileText,
  url: Link2,
  youtube: Video,
  newsletter: FileText,
} as const;

export default async function SourcesPage() {
  let rows: Array<typeof sources.$inferSelect> = [];
  let error: string | null = null;

  try {
    const identityId = await getActiveIdentityId();
    rows = await getDb()
      .select()
      .from(sources)
      .where(eq(sources.identityId, identityId))
      .orderBy(desc(sources.createdAt))
      .limit(50);
  } catch (caught) {
    error = caught instanceof Error ? caught.message : "Unknown error";
  }

  return (
    <AppShell>
      <PageHeader
        title="Sources"
        description="Long-form input is normalized and stored with its extraction method and confidence. Nothing reaches generation without provenance."
      />

      <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
        <Panel className="h-fit p-5">
          <h2 className="text-sm font-semibold">Add a source</h2>
          <p className="mt-1 mb-4 text-xs text-muted">
            Text only. YouTube captions are read with yt-dlp; audio is never
            transcribed.
          </p>
          <SourceIngestForm />
        </Panel>

        <div className="space-y-3">
          {error ? (
            <div className="rounded-lg border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
              {error}
            </div>
          ) : null}

          {rows.length === 0 && !error ? (
            <div className="rounded-lg border border-dashed border-line bg-panel/40 px-6 py-12 text-center">
              <p className="text-sm font-medium">No sources yet</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
                Start with one long article or a YouTube transcript. Atoms
                extracted from it become the raw material for every post.
              </p>
            </div>
          ) : null}

          {rows.map((source) => {
            const Icon = KIND_ICON[source.kind] ?? FileText;
            return (
              <Link key={source.id} href={`/sources/${source.id}`} className="group block">
                <Panel className="p-4 transition-colors group-hover:border-accent/40">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-panel-2 text-muted">
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {source.title ?? "Untitled source"}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {source.kind} · {source.wordCount.toLocaleString()} words ·{" "}
                        {source.extractionMethod.replaceAll("_", " ")} ·{" "}
                        {Math.round(source.extractionConfidence * 100)}%
                        confidence
                      </p>
                    </div>
                    <ArrowRight className="mt-1 size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
                  </div>
                </Panel>
              </Link>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
