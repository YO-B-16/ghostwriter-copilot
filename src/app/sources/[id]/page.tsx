import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { and, eq } from "drizzle-orm";
import { AppShell } from "@/components/app-shell";
import { PageHeader, Panel } from "@/components/page-header";
import { ExtractAtomsButton } from "@/components/extract-atoms-button";
import { getDb } from "@/db/client";
import { atoms, sources } from "@/db/schema";
import { getActiveIdentityId } from "@/lib/identity/service";
import { ATOM_TYPES } from "@/lib/atoms/types";

export const dynamic = "force-dynamic";

export default async function SourceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = getDb();

  const identityId = await getActiveIdentityId();
  const rows = await db
    .select()
    .from(sources)
    .where(and(eq(sources.id, id), eq(sources.identityId, identityId)))
    .limit(1);
  const source = rows[0];
  if (!source) notFound();

  const atomRows = await db
    .select()
    .from(atoms)
    .where(eq(atoms.sourceId, id))
    .orderBy(atoms.createdAt);

  const grouped = new Map<string, typeof atomRows>();
  for (const atom of atomRows) {
    const list = grouped.get(atom.type) ?? [];
    list.push(atom);
    grouped.set(atom.type, list);
  }

  return (
    <AppShell>
      <Link
        href="/sources"
        className="mb-4 inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink"
      >
        <ArrowLeft className="size-3.5" /> All sources
      </Link>

      <PageHeader
        title={source.title ?? "Untitled source"}
        description={`${source.kind} · ${source.wordCount.toLocaleString()} words · ${source.extractionMethod.replaceAll("_", " ")} · ${Math.round(source.extractionConfidence * 100)}% confidence`}
        action={
          <ExtractAtomsButton sourceId={source.id} atomCount={atomRows.length} />
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Panel className="p-5">
            <h2 className="mb-3 text-sm font-semibold">
              Atoms ({atomRows.length})
            </h2>

            {atomRows.length === 0 ? (
              <p className="text-sm text-muted">
                No atoms yet. Extraction reads the source in chunks and keeps
                stories, claims, statistics, frameworks, quotes and objections,
                each with a locator back to the text.
              </p>
            ) : (
              <div className="space-y-5">
                {ATOM_TYPES.filter((type) => grouped.has(type)).map((type) => (
                  <section key={type}>
                    <h3 className="mb-2 text-[11px] uppercase tracking-wider text-muted">
                      {type.replaceAll("_", " ")} ({grouped.get(type)?.length})
                    </h3>
                    <ul className="space-y-2">
                      {(grouped.get(type) ?? []).map((atom) => (
                        <li
                          key={atom.id}
                          className="rounded-md border border-line bg-panel-2 p-3"
                        >
                          <p className="text-sm leading-relaxed">{atom.text}</p>
                          {atom.quote && atom.quote !== atom.text ? (
                            <p className="mt-2 border-l-2 border-accent/40 pl-3 text-xs italic text-muted">
                              “{atom.quote}”
                            </p>
                          ) : null}
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                            <span className="font-mono">{atom.locator ?? "chunk"}</span>
                            {atom.tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full border border-line px-2 py-0.5"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel className="p-5">
            <h2 className="text-sm font-semibold">Provenance</h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Kind</dt>
                <dd>{source.kind}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Author</dt>
                <dd className="truncate">{source.author ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Words</dt>
                <dd>{source.wordCount.toLocaleString()}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Extraction</dt>
                <dd>{Math.round(source.extractionConfidence * 100)}%</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Hash</dt>
                <dd className="font-mono">{source.contentHash.slice(0, 12)}…</dd>
              </div>
            </dl>
            {source.url ? (
              <a
                href={source.url}
                target="_blank"
                rel="noreferrer"
                className="mt-4 block truncate text-xs text-accent hover:underline"
              >
                {source.url}
              </a>
            ) : null}
          </Panel>

          <Panel className="p-5">
            <details>
              <summary className="cursor-pointer text-sm font-semibold">
                Full extracted text
              </summary>
              <div className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap text-xs leading-relaxed text-muted">
                {source.rawText}
              </div>
            </details>
          </Panel>
        </div>
      </div>
    </AppShell>
  );
}
