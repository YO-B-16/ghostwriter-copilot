import { NextResponse } from "next/server";
import { analyzeVoice } from "@/lib/voice/analyze";
import { LlmError } from "@/lib/ai/provider";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST() {
  try {
    const result = await analyzeVoice();
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof LlmError) {
      return NextResponse.json(
        { error: `The model provider failed (${error.status}).` },
        { status: 502 },
      );
    }
    const message = error instanceof Error ? error.message : "Analysis failed.";
    return NextResponse.json(
      { error: message },
      { status: /at least three/i.test(message) ? 409 : 500 },
    );
  }
}
