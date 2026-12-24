import { AppShell } from "@/components/app-shell";
import { PageHeader, Panel } from "@/components/page-header";
import { SettingsForm } from "@/components/settings-form";
import { getPublicSettings } from "@/lib/settings/service";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  let initial = null;
  let error: string | null = null;

  try {
    initial = await getPublicSettings();
  } catch (caught) {
    error = caught instanceof Error ? caught.message : "Unknown error";
  }

  return (
    <AppShell>
      <PageHeader
        title="Settings"
        description="Bring your own model provider. Any OpenAI-compatible endpoint works, including a local model server. Settings take effect on the next request; no redeploy required."
      />

      {error ? (
        <div className="rounded-lg border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
          {error}
        </div>
      ) : initial ? (
        <Panel className="p-6">
          <SettingsForm initial={initial} />
        </Panel>
      ) : null}
    </AppShell>
  );
}
