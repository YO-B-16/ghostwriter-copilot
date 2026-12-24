import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { ChatThread, type ChatMessageView } from "@/components/chat-thread";
import { getChatMessages, getChatSession } from "@/lib/chat/service";
import { getProfile } from "@/lib/profiles/service";
import { scoreCompleteness } from "@/lib/profiles/completeness";
import { PROFILE_LABELS, emptyProfile, type ProfileType } from "@/lib/schemas/profiles";

export const dynamic = "force-dynamic";

export default async function ChatSessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getChatSession(id);
  if (!session) notFound();

  const messages = await getChatMessages(id);

  const views: ChatMessageView[] = messages
    .filter(
      (message) =>
        (message.role === "user" || message.role === "assistant") &&
        message.content.trim().length > 0,
    )
    .map((message) => ({
      id: message.id,
      role: message.role as "user" | "assistant",
      content: message.content,
    }));

  let completeness = null;
  if (session.mode === "interview" && session.profileType) {
    const type = session.profileType as ProfileType;
    const profile = await getProfile(type);
    completeness = scoreCompleteness(type, profile?.json ?? emptyProfile(type));
  }

  const profileLabel =
    session.mode === "interview" && session.profileType
      ? PROFILE_LABELS[session.profileType as ProfileType]
      : "Create posts";

  return (
    <AppShell>
      <Link
        href="/chat"
        className="mb-4 inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink"
      >
        <ArrowLeft className="size-3.5" /> All conversations
      </Link>

      <PageHeader
        title={session.title}
        description={`${profileLabel} · ${session.status} · ${session.mode === "interview" ? "one question at a time" : "pipeline copilot"}`}
      />

      <ChatThread
        sessionId={session.id}
        mode={session.mode}
        profileType={session.profileType}
        initialMessages={views}
        initialCompleteness={completeness}
        initialStatus={session.status}
      />
    </AppShell>
  );
}
