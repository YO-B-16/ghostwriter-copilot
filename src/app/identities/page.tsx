import { count } from "drizzle-orm";
import { AppShell } from "@/components/app-shell";
import { PageHeader, Panel } from "@/components/page-header";
import { CreateIdentityForm } from "@/components/create-identity-form";
import { SwitchIdentityButton } from "@/components/switch-identity-button";
import { getDb } from "@/db/client";
import { profiles, sources } from "@/db/schema";
import { getActiveIdentity, listIdentities } from "@/lib/identity/service";

export const dynamic = "force-dynamic";

export default async function IdentitiesPage() {
  const db = getDb();

  let identities: Awaited<ReturnType<typeof listIdentities>> = [];
  let activeId = "";
  let profileCounts = new Map<string, number>();
  let sourceCounts = new Map<string, number>();
  let error: string | null = null;

  try {
    identities = await listIdentities();
    activeId = (await getActiveIdentity()).id;

    const [profileRows, sourceRows] = await Promise.all([
      db
        .select({ identityId: profiles.identityId, value: count() })
        .from(profiles)
        .groupBy(profiles.identityId),
      db
        .select({ identityId: sources.identityId, value: count() })
        .from(sources)
        .groupBy(sources.identityId),
    ]);

    profileCounts = new Map(profileRows.map((row) => [row.identityId, row.value]));
    sourceCounts = new Map(sourceRows.map((row) => [row.identityId, row.value]));
  } catch (caught) {
    error = caught instanceof Error ? caught.message : "Unknown error";
  }

  return (
    <AppShell>
      <PageHeader
        title="Identities"
        description="Each identity has its own five context profiles, its own sources, atoms and interviews. Switch from the header or here."
      />

      {error ? (
        <div className="mb-6 rounded-lg border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-3">
          {identities.map((identity) => {
            const active = identity.id === activeId;
            return (
              <Panel key={identity.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-semibold">
                      {identity.name}
                      {active ? (
                        <span className="rounded-full border border-ok/40 bg-ok/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-ok">
                          Active
                        </span>
                      ) : null}
                      {identity.metadata?.synthetic ? (
                        <span className="rounded-full border border-warn/40 bg-warn/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-warn">
                          Synthetic
                        </span>
                      ) : null}
                    </h2>
                    <p className="mt-1 text-xs text-muted">
                      {identity.company ?? "No company"} · /{identity.slug}
                    </p>
                  </div>
                  {!active ? <SwitchIdentityButton id={identity.id} /> : null}
                </div>

                <div className="mt-4 flex gap-6 text-xs text-muted">
                  <span>
                    <span className="text-ink">{profileCounts.get(identity.id) ?? 0}</span>{" "}
                    profiles
                  </span>
                  <span>
                    <span className="text-ink">{sourceCounts.get(identity.id) ?? 0}</span>{" "}
                    sources
                  </span>
                </div>
              </Panel>
            );
          })}
        </div>

        <Panel className="h-fit p-5">
          <h2 className="text-sm font-semibold">New identity</h2>
          <p className="mt-1 mb-4 text-xs text-muted">
            Blank identities start with five empty profiles and no sources. Use
            the Copilot interview to build them, then add sources from the
            Sources page.
          </p>
          <CreateIdentityForm />
        </Panel>
      </div>
    </AppShell>
  );
}
