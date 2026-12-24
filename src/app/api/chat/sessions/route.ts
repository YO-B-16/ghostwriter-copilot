import { NextResponse } from "next/server";
import { z } from "zod";
import { createChatSession, listChatSessions } from "@/lib/chat/service";
import { runChatTurn } from "@/lib/chat/run";
import { LlmError } from "@/lib/ai/provider";
import { profileTypeSchema } from "@/lib/schemas/profiles";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const bodySchema = z.object({
  mode: z.enum(["interview", "create"]),
  profileType: profileTypeSchema.optional(),
});

export async function GET() {
  try {
    const sessions = await listChatSessions();
    return NextResponse.json({ sessions });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Could not load sessions.",
        detail: error instanceof Error ? error.message : "unknown",
      },
      { status: 503 },
    );
  }
}

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (parsed.data.mode === "interview" && !parsed.data.profileType) {
    return NextResponse.json(
      { error: "profileType is required for interview sessions." },
      { status: 400 },
    );
  }

  try {
    const session = await createChatSession({
      mode: parsed.data.mode,
      profileType: parsed.data.profileType ?? null,
    });

    // Seed the conversation with the assistant's opening turn.
    try {
      await runChatTurn(session.id, null);
    } catch (error) {
      if (error instanceof LlmError) {
        return NextResponse.json(
          {
            session,
            warning:
              error.status === 401 || error.status === 403
                ? "The model provider rejected the request. Check LLM_API_KEY."
                : `The opening turn failed (${error.status}). Send a message to retry.`,
          },
          { status: 201 },
        );
      }
      throw error;
    }

    return NextResponse.json({ session }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Could not create the session.",
        detail: error instanceof Error ? error.message : "unknown",
      },
      { status: 500 },
    );
  }
}
