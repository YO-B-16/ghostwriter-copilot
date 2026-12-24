import Link from "next/link";
import { ArrowRight, CircleDashed } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader, Panel } from "@/components/page-header";
import { listProfiles } from "@/lib/profiles/service";
import {
  PROFILE_LABELS,
  PROFILE_SECTIONS,
  profileTypeSchema,
} from "@/lib/schemas/profiles";

export const dynamic = "force-dynamic";

export default async function ProfilesPage() {
  let rows: Awaited<ReturnType<typeof listProfiles>> = [];
  let error: string | null = null;

  try {
    rows = await listProfiles();
  } catch (caught) {
    error = caught instanceof Error ? caught.message : "Unknown error";
  }

  const byType = new Map(rows.map((row) => [row.type, row]));

  return (
    <AppShell>
      <PageHeader
        title="Context profiles"
        description="Five validated profiles drive every generation run. Each is versioned, scored for completeness, and blocked from activation below 80%."
      />

      {error ? (
        <div className="mb-6 rounded-lg border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {profileTypeSchema.options.map((type) => {
          const row = byType.get(type);
          const percent = row?.completeness ?? 0;
          const sections = PROFILE_SECTIONS[type].length;

          return (
            <Link key={type} href={`/profiles/${type}`} className="group">
              <Panel className="h-full p-5 transition-colors group-hover:border-accent/40">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-semibold">
                      {PROFILE_LABELS[type]}
                      {row && (row.json.metadata as { synthetic?: boolean })?.synthetic ? (
                        <span className="rounded-full border border-warn/40 bg-warn/10 px-2 py-0.5 text-[10px] font-normal uppercase tracking-wider text-warn">
                          Synthetic
                        </span>
                      ) : null}
                    </h2>
                    <p className="mt-1 font-mono text-[11px] text-muted">
                      {type}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] uppercase tracking-wider ${
                      row?.status === "active"
                        ? "bg-ok/10 text-ok"
                        : "bg-panel-2 text-muted"
                    }`}
                  >
                    {row?.status ?? "not started"}
                  </span>
                </div>

                <div className="mt-6">
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span>
                      {row ? `v${row.version}` : "—"} · {sections} sections
                    </span>
                    <span className="font-mono">{percent}%</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-panel-2">
                    <div
                      className="h-full rounded-full bg-accent transition-all"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-muted">
                    {row ? (
                      <>
                        {row.status === "active" || row.completeness >= 80 ? null : (
                          <CircleDashed className="size-3.5" />
                        )}
                        {row.status === "active"
                          ? "Active and in use"
                          : row.completeness >= 80
                            ? "Ready to activate"
                            : "Needs more coverage"}
                      </>
                    ) : (
                      <>
                        <CircleDashed className="size-3.5" /> Empty profile
                      </>
                    )}
                  </span>
                  <ArrowRight className="size-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
                </div>
              </Panel>
            </Link>
          );
        })}
      </div>
    </AppShell>
  );
}
