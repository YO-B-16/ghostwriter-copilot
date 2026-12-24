import { NextResponse } from "next/server";
import { z } from "zod";
import { runChatTurn } from "@/lib/chat/run";
import { LlmError } from "@/lib/ai/provider";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const bodySchema = z.object({
  content: z.string().min(1).max(8_000),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ error: "Message is required." }, { status: 400 });
  }

  try {
    const result = await runChatTurn(id, parsed.data.content);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof LlmError) {
      const message =
        error.status === 401 || error.status === 403
          ? "The model provider rejected the request. Check LLM_API_KEY."
          : `The model provider failed (${error.status}). Try again.`;
      return NextResponse.json({ error: message }, { status: 502 });
    }

    const message = error instanceof Error ? error.message : "Turn failed.";
    const status = /not found|closed/i.test(message) ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
