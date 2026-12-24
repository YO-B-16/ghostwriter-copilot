import { count, desc, eq } from "drizzle-orm";
import { getActiveIdentityId } from "@/lib/identity/service";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { GenerateForm } from "@/components/generate-form";
import { getDb } from "@/db/client";
import { atoms, profiles, sources } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function GeneratePage() {
  const db = getDb();

  let sourceRows: Array<{
    id: string;
    title: string | null;
    kind: "paste" | "url" | "youtube" | "newsletter";
    atoms: number;
  }> = [];
  let activeProfiles = 0;
  let error: string | null = null;

  try {
    const identityId = await getActiveIdentityId();
    sourceRows = await db
      .select({
        id: sources.id,
        title: sources.title,
        kind: sources.kind,
        atoms: count(atoms.id),
      })
      .from(sources)
      .leftJoin(atoms, eq(atoms.sourceId, sources.id))
      .where(eq(sources.identityId, identityId))
      .groupBy(sources.id, sources.title, sources.kind)
      .orderBy(desc(sources.createdAt))
      .limit(50);

    const [profileCount] = await db
      .select({ value: count() })
      .from(profiles)
      .where(eq(profiles.status, "active"));
    activeProfiles = profileCount?.value ?? 0;
  } catch (caught) {
    error = caught instanceof Error ? caught.message : "Unknown error";
  }

  return (
    <AppShell>
      <PageHeader
        title="Generate"
        description="A brief fixes the purpose, audience stage, angle, proof and CTA before a word is written. Drafts are then screened by five gates."
      />

      {error ? (
        <div className="mb-6 rounded-lg border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
          {error}
        </div>
      ) : null}

      {activeProfiles < 5 ? (
        <div className="mb-6 rounded-lg border border-warn/40 bg-warn/10 px-4 py-3 text-sm text-warn">
          {activeProfiles} of 5 context profiles are active. All five are
          required before generation.
        </div>
      ) : null}

      {sourceRows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line bg-panel/40 px-6 py-12 text-center">
          <p className="text-sm font-medium">No sources yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
            Add a source and extract its atoms first. Generation never reads raw
            transcripts directly.
          </p>
        </div>
      ) : (
        <GenerateForm sources={sourceRows} />
      )}
    </AppShell>
  );
}
