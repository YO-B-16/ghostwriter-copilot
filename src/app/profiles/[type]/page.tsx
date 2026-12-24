import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, X } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader, Panel } from "@/components/page-header";
import { ProfileView } from "@/components/profile-view";
import { getProfile } from "@/lib/profiles/service";
import { scoreCompleteness } from "@/lib/profiles/completeness";
import {
  PROFILE_LABELS,
  PROFILE_SECTIONS,
  emptyProfile,
  profileTypeSchema,
} from "@/lib/schemas/profiles";

export const dynamic = "force-dynamic";

export default async function ProfileDetailPage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;
  const parsedType = profileTypeSchema.safeParse(type);
  if (!parsedType.success) notFound();

  const profile = await getProfile(parsedType.data);
  const json = profile?.json ?? emptyProfile(parsedType.data);
  const completeness = scoreCompleteness(parsedType.data, json);
  const sections = PROFILE_SECTIONS[parsedType.data];

  return (
    <AppShell>
      <Link
        href="/profiles"
        className="mb-4 inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink"
      >
        <ArrowLeft className="size-3.5" /> All profiles
      </Link>

      <PageHeader
        title={PROFILE_LABELS[parsedType.data]}
        description={
          profile
            ? `Version ${profile.version} · ${profile.status} · updated ${profile.updatedAt.toISOString().slice(0, 10)}`
            : "Not created yet. Edit the JSON below and save to create version 1."
        }
      />

      {(json.metadata as { synthetic?: boolean })?.synthetic ? (
        <div className="mb-6 rounded-lg border border-warn/40 bg-warn/10 px-4 py-3 text-sm text-warn">
          Synthetic persona for testing. This is not a real person or business;
          do not publish content attributed to it.
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <Panel className="p-5">
          <ProfileView
            type={parsedType.data}
            initialJson={json}
            status={profile?.status ?? "draft"}
            completeness={completeness}
          />
        </Panel>

        <div className="space-y-4">
          <Panel className="p-5">
            <h2 className="text-sm font-semibold">Section coverage</h2>
            <p className="mt-1 text-xs text-muted">
              {completeness.percent}% complete. Activation requires 80%.
            </p>
            <ul className="mt-4 space-y-2">
              {sections.map((section) => {
                const covered = completeness.covered.includes(section);
                return (
                  <li
                    key={section}
                    className="flex items-center gap-2 text-xs"
                  >
                    {covered ? (
                      <Check className="size-3.5 text-ok" />
                    ) : (
                      <X className="size-3.5 text-muted" />
                    )}
                    <span
                      className={
                        covered ? "text-ink" : "text-muted"
                      }
                    >
                      {section.replaceAll("_", " ")}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <Panel className="p-5">
            <h2 className="text-sm font-semibold">Rules</h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted">
              <li>Unknown fields are preserved on save.</li>
              <li>Empty strings and arrays count as missing.</li>
              <li>Every save appends a version; history is never rewritten.</li>
              <li>
                Editing an active profile below 80% automatically returns it to
                draft.
              </li>
            </ul>
          </Panel>
        </div>
      </div>
    </AppShell>
  );
}
