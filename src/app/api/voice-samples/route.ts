import { NextResponse } from "next/server";
import { z } from "zod";
import {
  addVoiceSamples,
  listVoiceSamples,
} from "@/lib/voice/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  samples: z
    .array(
      z.object({
        content: z.string().min(20).max(8_000),
        channel: z.enum(["linkedin", "x", "other"]).default("linkedin"),
        sourceUrl: z.string().url().max(2_000).optional(),
        postedAt: z.string().max(40).optional(),
      }),
    )
    .min(1)
    .max(50),
});

export async function GET() {
  try {
    const samples = await listVoiceSamples();
    return NextResponse.json({ samples });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Could not load voice samples.",
        detail: error instanceof Error ? error.message : "unknown",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Each sample needs 20–8000 characters." },
      { status: 400 },
    );
  }

  try {
    const samples = await addVoiceSamples(parsed.data.samples);
    return NextResponse.json({ samples }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Could not save the samples.",
        detail: error instanceof Error ? error.message : "unknown",
      },
      { status: 500 },
    );
  }
}
