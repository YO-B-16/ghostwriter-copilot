import { NextResponse } from "next/server";
import { z } from "zod";
import { complete } from "@/lib/ai/provider";
import { type LlmConfig } from "@/lib/ai/config";
import { getPublicSettings, getStoredApiKey } from "@/lib/settings/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const bodySchema = z
  .object({
    baseUrl: z.string().url().optional(),
    apiKey: z.string().max(500).optional(),
    modelStrong: z.string().min(1).max(200).optional(),
  })
  .optional();

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid test request." }, { status: 400 });
  }

  try {
    const current = await getPublicSettings();
    const storedKey = await getStoredApiKey();

    const config: LlmConfig = {
      baseUrl: parsed.data?.baseUrl ?? current.baseUrl,
      apiKey:
        parsed.data?.apiKey?.trim() ||
        storedKey ||
        process.env.LLM_API_KEY ||
        "",
      modelStrong: parsed.data?.modelStrong ?? current.modelStrong,
      modelCheap: current.modelCheap,
      supportsThinking: current.supportsThinking,
    };

    if (!config.apiKey) {
      return NextResponse.json(
        { error: "No API key to test. Enter one or save it first." },
        { status: 400 },
      );
    }

    const result = await complete(
      [{ role: "user", content: "Reply with the single word: OK" }],
      {
        maxTokens: 16,
        temperature: 0,
        thinking: "disabled",
        timeoutMs: 20_000,
        configOverride: config,
      },
    );

    return NextResponse.json({
      ok: true,
      model: result.model,
      latencyMs: result.latencyMs,
      text: result.text.slice(0, 40),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Connection test failed.",
        detail: error instanceof Error ? error.message : "unknown",
      },
      { status: 502 },
    );
  }
}
