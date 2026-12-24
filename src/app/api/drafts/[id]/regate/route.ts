import { NextResponse } from "next/server";
import { loadDraftContext, toGateContext } from "@/lib/pipeline/draft-context";
import { evaluateDraft, persistGates } from "@/lib/pipeline/evaluate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 180;

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  try {
    const draftContext = await loadDraftContext(id);
    const gates = await evaluateDraft(toGateContext(draftContext));
    await persistGates(draftContext.draft.id, gates, { replace: true });
    return NextResponse.json({ draft: draftContext.draft, gates });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Re-check failed.";
    return NextResponse.json(
      { error: message },
      { status: /not found/i.test(message) ? 404 : 500 },
    );
  }
}
