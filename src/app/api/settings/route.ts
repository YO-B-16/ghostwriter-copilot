import { NextResponse } from "next/server";
import { z } from "zod";
import { getPublicSettings, saveSettings } from "@/lib/settings/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  baseUrl: z.string().url(),
  apiKey: z.string().max(500).optional(),
  clearKey: z.boolean().optional(),
  modelStrong: z.string().min(1).max(200),
  modelCheap: z.string().min(1).max(200),
  supportsThinking: z.boolean(),
});

export async function GET() {
  try {
    return NextResponse.json(await getPublicSettings());
  } catch (error) {
    return NextResponse.json(
      {
        error: "Could not load settings.",
        detail: error instanceof Error ? error.message : "unknown",
      },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid settings.", details: parsed.error.issues.map((i) => i.message) },
      { status: 400 },
    );
  }

  try {
    await saveSettings(parsed.data);
    return NextResponse.json(await getPublicSettings());
  } catch (error) {
    return NextResponse.json(
      {
        error: "Could not save settings.",
        detail: error instanceof Error ? error.message : "unknown",
      },
      { status: 500 },
    );
  }
}
