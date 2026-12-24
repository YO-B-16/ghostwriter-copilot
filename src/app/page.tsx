import Link from "next/link";
import { count, desc, eq } from "drizzle-orm";
import {
  ArrowRight,
  CircleCheck,
  CircleDashed,
  Database,
  Layers,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { EmptyState, PageHeader, Panel } from "@/components/page-header";
import { getDb } from "@/db/client";
import { briefs, drafts, profiles, sources } from "@/db/schema";
import { getActiveIdentityId } from "@/lib/identity/service";
import { PIPELINE_STEPS, STEP_META } from "@/lib/pipeline/types";
import { PROFILE_LABELS, profileTypeSchema } from "@/lib/schemas/profiles";

export const dynamic = "force-dynamic";

type Status = {
  dbOk: boolean;
  dbError?: string;
  profileCount: number;
  draftCount: number;
  profileRows: Array<{
    type: string;
    status: string;
    completeness: number;
  }>;
  llmConfigured: boolean;
};

async function loadStatus(): Promise<Status> {
  const llmConfigured = Boolean(process.env.LLM_API_KEY);

  try {
    const db = getDb();
    const identityId = await getActiveIdentityId();
    const [profileCountRow, draftCountRow, rows] = await Promise.all([
      db
        .select({ value: count() })
        .from(profiles)
        .where(eq(profiles.identityId, identityId)),
      db
        .select({ value: count() })
        .from(drafts)
        .innerJoin(briefs, eq(drafts.briefId, briefs.id))
        .innerJoin(sources, eq(briefs.sourceId, sources.id))
        .where(eq(sources.identityId, identityId)),
      db
        .select({
          type: profiles.type,
          status: profiles.status,
          completeness: profiles.completeness,
        })
        .from(profiles)
        .where(eq(profiles.identityId, identityId))
        .orderBy(desc(profiles.updatedAt)),
    ]);

    return {
      dbOk: true,
      profileCount: profileCountRow[0]?.value ?? 0,
      draftCount: draftCountRow[0]?.value ?? 0,
      profileRows: rows,
      llmConfigured,
    };
  } catch (error) {
    return {
      dbOk: false,
      dbError: error instanceof Error ? error.message : "Unknown database error",
      profileCount: 0,
      draftCount: 0,
      profileRows: [],
      llmConfigured,
    };
  }
}

export default async function OverviewPage() {
  const status = await loadStatus();
  const byType = new Map(status.profileRows.map((row) => [row.type, row]));

  return (
    <AppShell>
      <PageHeader
        title="Overview"
        description="A context-driven ghostwriting system. Every post starts from five validated profiles, a structured brief, and a set of quality gates."
        action={
          <Link
            href="/generate"
            className="inline-flex items-center gap-2 rounded-md bg-accent px-3 py-2 text-sm font-medium text-[#0b0d11] transition-opacity hover:opacity-90"
          >
            <Sparkles className="size-4" />
            New post
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatusCard
          icon={<Database className="size-4" />}
          label="Database"
          value={status.dbOk ? "Connected" : "Unavailable"}
          tone={status.dbOk ? "ok" : "bad"}
          hint={
            status.dbOk
              ? `${status.profileCount} profiles · ${status.draftCount} drafts`
              : status.dbError
          }
        />
        <StatusCard
          icon={<Sparkles className="size-4" />}
          label="Model provider"
          value={status.llmConfigured ? "Configured" : "Missing key"}
          tone={status.llmConfigured ? "ok" : "warn"}
          hint={process.env.LLM_MODEL_STRONG ?? "LLM_MODEL_STRONG not set"}
        />
        <StatusCard
          icon={<Layers className="size-4" />}
          label="Context profiles"
          value={`${status.profileRows.length} / 5`}
          tone={status.profileRows.length === 5 ? "ok" : "warn"}
          hint="All five are required before generation"
        />
        <StatusCard
          icon={<ArrowRight className="size-4" />}
          label="Pipeline"
          value="Operational"
          tone="ok"
          hint="Brief → draft → gates → revision"
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel className="p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Pipeline</h2>
              <p className="mt-1 text-xs text-muted">
                Each step is persisted, inspectable, and re-runnable.
              </p>
            </div>
            <Link
              href="/runs"
              className="text-xs text-accent hover:underline"
            >
              View runs
            </Link>
          </div>

          <ol className="space-y-1">
            {PIPELINE_STEPS.map((step, index) => (
              <li key={step} className="relative flex gap-4 pb-5 last:pb-0">
                {index < PIPELINE_STEPS.length - 1 ? (
                  <span className="absolute left-[13px] top-7 h-full w-px bg-line" />
                ) : null}
                <span className="relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border border-line bg-panel-2 font-mono text-[11px] text-muted">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium">{STEP_META[step].label}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">
                    {STEP_META[step].description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel className="p-6">
          <h2 className="text-sm font-semibold">Profile readiness</h2>
          <p className="mt-1 text-xs text-muted">
            A profile below 80% completeness cannot be activated.
          </p>

          <ul className="mt-5 space-y-3">
            {profileTypeSchema.options.map((type) => {
              const row = byType.get(type);
              return (
                <li key={type} className="flex items-center gap-3">
                  {row ? (
                    <CircleCheck className="size-4 shrink-0 text-ok" />
                  ) : (
                    <CircleDashed className="size-4 shrink-0 text-muted" />
                  )}
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {PROFILE_LABELS[type]}
                  </span>
                  <span className="font-mono text-xs text-muted">
                    {row ? `${row.completeness}%` : "—"}
                  </span>
                </li>
              );
            })}
          </ul>

          {status.profileRows.length === 0 ? (
            <div className="mt-5">
              <EmptyState
                title="No profiles yet"
                description="Start with the Personal and ICP interviews; they carry the most weight in the generation prompt."
                hint="Profiles → New interview"
              />
            </div>
          ) : null}
        </Panel>
      </div>

      {!status.dbOk ? (
        <div className="mt-6 rounded-lg border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
          Database unavailable. Start Postgres with{" "}
          <code className="font-mono text-xs">docker compose up -d db</code> and
          run <code className="font-mono text-xs">npm run db:push</code>.
        </div>
      ) : null}
    </AppShell>
  );
}

function StatusCard({
  icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
  tone: "ok" | "warn" | "bad";
}) {
  const toneClass =
    tone === "ok" ? "text-ok" : tone === "warn" ? "text-warn" : "text-bad";

  return (
    <Panel className="p-5">
      <div className="flex items-center gap-2 text-muted">
        {icon}
        <span className="text-xs uppercase tracking-wider">{label}</span>
      </div>
      <p className={`mt-3 text-lg font-semibold ${toneClass}`}>{value}</p>
      {hint ? (
        <p className="mt-1 line-clamp-2 text-xs text-muted">{hint}</p>
      ) : null}
    </Panel>
  );
}
