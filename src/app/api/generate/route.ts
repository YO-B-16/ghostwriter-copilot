import { NextResponse } from "next/server";
import { z } from "zod";
import { LlmError } from "@/lib/ai/provider";
import { channelSchema, purposeSchema } from "@/lib/policy/purposes";
import { generatePosts, MAX_VARIANTS } from "@/lib/pipeline/run";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const bodySchema = z.object({
  sourceId: z.string().uuid(),
  purpose: z.enum(purposeSchema),
  channel: z.enum(channelSchema),
  variants: z.number().int().min(1).max(MAX_VARIANTS).default(3),
});

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid generation request." }, { status: 400 });
  }

  try {
    const result = await generatePosts(parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof LlmError) {
      const message =
        error.status === 401 || error.status === 403
          ? "The model provider rejected the request. Check LLM_API_KEY."
          : `The model provider failed (${error.status}). Try again.`;
      return NextResponse.json({ error: message }, { status: 502 });
    }

    const message = error instanceof Error ? error.message : "Generation failed.";
    const status = /not found|missing|no atoms|must be active/i.test(message)
      ? 409
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
