import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { sources } from "@/db/schema";
import { getActiveIdentityId } from "@/lib/identity/service";
import { LlmError } from "@/lib/ai/provider";
import {
  extractAtomsForSource,
  listAtomsForSource,
} from "@/lib/atoms/extract";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

type RouteContext = { params: Promise<{ id: string }> };

async function ownsSource(id: string): Promise<boolean> {
  const identityId = await getActiveIdentityId();
  const rows = await getDb()
    .select({ id: sources.id })
    .from(sources)
    .where(and(eq(sources.id, id), eq(sources.identityId, identityId)))
    .limit(1);
  return rows.length > 0;
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;

  try {
    if (!(await ownsSource(id))) {
      return NextResponse.json({ error: "Source not found." }, { status: 404 });
    }
    const atoms = await listAtomsForSource(id);
    return NextResponse.json({ atoms });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Could not load atoms.",
        detail: error instanceof Error ? error.message : "unknown",
      },
      { status: 500 },
    );
  }
}

export async function POST(_request: Request, context: RouteContext) {
  const { id } = await context.params;

  try {
    if (!(await ownsSource(id))) {
      return NextResponse.json({ error: "Source not found." }, { status: 404 });
    }
    const result = await extractAtomsForSource(id);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof LlmError) {
      const message =
        error.status === 401 || error.status === 403
          ? "The model provider rejected the request. Check LLM_API_KEY and LLM_BASE_URL."
          : `The model provider failed (${error.status}). Try again or switch model.`;
      return NextResponse.json({ error: message }, { status: 502 });
    }

    const message = error instanceof Error ? error.message : "Extraction failed.";
    const status = /not found/i.test(message) ? 404 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
