import Link from "next/link";
import { ArrowRight, MessageSquare, Sparkles } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader, Panel } from "@/components/page-header";
import { NewSessionForm } from "@/components/new-session-form";
import { listChatSessions } from "@/lib/chat/service";
import { PROFILE_LABELS, profileTypeSchema } from "@/lib/schemas/profiles";

export const dynamic = "force-dynamic";

export default async function ChatIndexPage() {
  let sessions: Awaited<ReturnType<typeof listChatSessions>> = [];
  let error: string | null = null;

  try {
    sessions = await listChatSessions();
  } catch (caught) {
    error = caught instanceof Error ? caught.message : "Unknown error";
  }

  return (
    <AppShell>
      <PageHeader
        title="Copilot"
        description="Two conversational modes on the same platform: build a context profile from zero, or ask the copilot to run the generation pipeline."
      />

      <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
        <Panel className="h-fit p-5">
          <h2 className="text-sm font-semibold">New session</h2>
          <p className="mt-1 mb-4 text-xs text-muted">
            Interviews build one profile. Create sessions produce posts from an
            existing source.
          </p>
          <NewSessionForm />
        </Panel>

        <div className="space-y-3">
          {error ? (
            <div className="rounded-lg border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
              {error}
            </div>
          ) : null}

          {sessions.length === 0 && !error ? (
            <div className="rounded-lg border border-dashed border-line bg-panel/40 px-6 py-12 text-center">
              <p className="text-sm font-medium">No conversations yet</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
                Start an interview to build your first profile, or open a create
                session once a source has atoms.
              </p>
            </div>
          ) : null}

          {sessions.map((session) => {
            const label =
              session.mode === "interview" && session.profileType
                ? PROFILE_LABELS[
                    profileTypeSchema.parse(session.profileType)
                  ]
                : "Create posts";

            return (
              <Link key={session.id} href={`/chat/${session.id}`} className="group block">
                <Panel className="p-4 transition-colors group-hover:border-accent/40">
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-panel-2 text-muted">
                      {session.mode === "interview" ? (
                        <MessageSquare className="size-4" />
                      ) : (
                        <Sparkles className="size-4" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{session.title}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {label} · {session.status} ·{" "}
                        {session.updatedAt.toISOString().slice(0, 16).replace("T", " ")}
                      </p>
                    </div>
                    <ArrowRight className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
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
