import { runInterviewTurn, type TurnResult } from "@/lib/interview/engine";
import { runCreateTurn } from "./create-engine";
import {
  appendChatMessage,
  getChatMessages,
  getChatSession,
  toChatHistory,
  updateChatSession,
} from "./service";

export async function runChatTurn(
  sessionId: string,
  userContent: string | null,
): Promise<TurnResult & { sessionId: string }> {
  const session = await getChatSession(sessionId);
  if (!session) throw new Error("Session not found.");
  if (session.status !== "active") throw new Error("This session is closed.");

  const trimmed = userContent?.trim() ?? null;
  const history = toChatHistory(await getChatMessages(sessionId));

  if (trimmed) {
    await appendChatMessage(sessionId, { role: "user", content: trimmed });
  }

  const result =
    session.mode === "interview"
      ? await runInterviewTurn({ session, history, userContent: trimmed })
      : await runCreateTurn({ session, history, userContent: trimmed });

  await appendChatMessage(sessionId, { role: "assistant", content: result.text });
  await updateChatSession(sessionId, {});

  return { ...result, sessionId };
}
