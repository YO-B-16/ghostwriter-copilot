import { and, asc, desc, eq } from "drizzle-orm";
import { getActiveIdentityId } from "@/lib/identity/service";
import { getDb } from "@/db/client";
import {
  chatMessages,
  chatSessions,
  type ChatMessageRecord,
  type ChatSession,
} from "@/db/schema";
import { PROFILE_LABELS, type ProfileType } from "@/lib/schemas/profiles";

export type ChatMode = "interview" | "create";

export async function createChatSession(input: {
  mode: ChatMode;
  profileType?: ProfileType | null;
  title?: string;
  identityId?: string;
}): Promise<ChatSession> {
  const identity = input.identityId ?? (await getActiveIdentityId());
  const title =
    input.title ??
    (input.mode === "interview" && input.profileType
      ? `${PROFILE_LABELS[input.profileType]} interview`
      : "New post session");

  const [created] = await getDb()
    .insert(chatSessions)
    .values({
      identityId: identity,
      mode: input.mode,
      profileType: input.profileType ?? null,
      title,
      metadata: {},
    })
    .returning();

  return created;
}

export async function listChatSessions(limit = 30, identityId?: string) {
  const identity = identityId ?? (await getActiveIdentityId());
  return getDb()
    .select()
    .from(chatSessions)
    .where(eq(chatSessions.identityId, identity))
    .orderBy(desc(chatSessions.updatedAt))
    .limit(limit);
}

export async function getChatSession(
  id: string,
  identityId?: string,
): Promise<ChatSession | null> {
  const identity = identityId ?? (await getActiveIdentityId());
  const rows = await getDb()
    .select()
    .from(chatSessions)
    .where(and(eq(chatSessions.id, id), eq(chatSessions.identityId, identity)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getChatMessages(
  sessionId: string,
): Promise<ChatMessageRecord[]> {
  return getDb()
    .select()
    .from(chatMessages)
    .where(eq(chatMessages.sessionId, sessionId))
    .orderBy(asc(chatMessages.createdAt));
}

export async function appendChatMessage(
  sessionId: string,
  message: {
    role: "user" | "assistant" | "tool" | "system";
    content: string;
    toolCalls?: unknown[];
    toolCallId?: string | null;
    name?: string | null;
  },
): Promise<ChatMessageRecord> {
  const [created] = await getDb()
    .insert(chatMessages)
    .values({
      sessionId,
      role: message.role,
      content: message.content,
      toolCalls: message.toolCalls,
      toolCallId: message.toolCallId ?? null,
      name: message.name ?? null,
    })
    .returning();
  return created;
}

export async function updateChatSession(
  id: string,
  patch: {
    metadata?: Record<string, unknown>;
    title?: string;
    status?: "active" | "completed" | "abandoned";
  },
): Promise<void> {
  await getDb()
    .update(chatSessions)
    .set({
      ...(patch.metadata ? { metadata: patch.metadata } : {}),
      ...(patch.title ? { title: patch.title } : {}),
      ...(patch.status ? { status: patch.status } : {}),
      updatedAt: new Date(),
    })
    .where(eq(chatSessions.id, id));
}

/** Only user/assistant text is replayed; tool traffic is audit data. */
export function toChatHistory(messages: ChatMessageRecord[], limit = 12) {
  return messages
    .filter(
      (message) =>
        (message.role === "user" || message.role === "assistant") &&
        message.content.trim().length > 0,
    )
    .slice(-limit)
    .map((message) => ({
      role: message.role as "user" | "assistant",
      content: message.content,
    }));
}
