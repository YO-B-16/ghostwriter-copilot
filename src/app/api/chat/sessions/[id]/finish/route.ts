import { NextResponse } from "next/server";
import {
  appendChatMessage,
  getChatMessages,
  getChatSession,
  toChatHistory,
  updateChatSession,
} from "@/lib/chat/service";
import { finishInterview } from "@/lib/interview/engine";
import { LlmError } from "@/lib/ai/provider";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 180;

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  try {
    const session = await getChatSession(id);
    if (!session) {
      return NextResponse.json({ error: "Session not found." }, { status: 404 });
    }
    if (session.mode !== "interview") {
      return NextResponse.json(
        { error: "Only interview sessions can be finalised." },
        { status: 400 },
      );
    }

    const history = toChatHistory(await getChatMessages(id), 24);
    const result = await finishInterview({ session, history });

    await appendChatMessage(id, { role: "assistant", content: result.text });
    await updateChatSession(id, { status: "completed" });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof LlmError) {
      return NextResponse.json(
        { error: `The model provider failed (${error.status}). Try again.` },
        { status: 502 },
      );
    }
    return NextResponse.json(
      {
        error: "Could not finalise the interview.",
        detail: error instanceof Error ? error.message : "unknown",
      },
      { status: 500 },
    );
  }
}
