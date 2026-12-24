import { AppShell } from "@/components/app-shell";
import { PageHeader, Panel } from "@/components/page-header";

type ModulePlaceholderProps = {
  title: string;
  description: string;
  milestone: string;
  capabilities: Array<{ title: string; body: string }>;
};

export function ModulePlaceholder({
  title,
  description,
  milestone,
  capabilities,
}: ModulePlaceholderProps) {
  return (
    <AppShell>
      <PageHeader
        title={title}
        description={description}
        action={
          <span className="rounded-full border border-warn/40 bg-warn/10 px-3 py-1 text-[11px] uppercase tracking-wider text-warn">
            {milestone}
          </span>
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        {capabilities.map((capability) => (
          <Panel key={capability.title} className="p-5">
            <h2 className="text-sm font-semibold">{capability.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {capability.body}
            </p>
          </Panel>
        ))}
      </div>

      <div className="mt-6 rounded-lg border border-dashed border-line bg-panel/40 px-5 py-4 text-sm text-muted">
        This surface is scaffolded but not yet wired. The data model, policy
        layer, and quality gates behind it already exist in{" "}
        <code className="font-mono text-xs">src/lib</code>.
      </div>
    </AppShell>
  );
}
