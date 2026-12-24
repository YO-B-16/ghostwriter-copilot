import { NextResponse } from "next/server";
import { z } from "zod";
import { loadDraftContext, toGateContext } from "@/lib/pipeline/draft-context";
import {
  evaluateDraft,
  persistGates,
} from "@/lib/pipeline/evaluate";
import { reviseDraft } from "@/lib/pipeline/draft";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const bodySchema = z.object({
  issues: z.array(z.string().min(3).max(500)).max(20).optional(),
  runId: z.string().uuid().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid revision request." }, { status: 400 });
  }

  try {
    const draftContext = await loadDraftContext(id);

    let issues = parsed.data.issues ?? [];
    if (issues.length === 0) {
      const gates = await evaluateDraft(toGateContext(draftContext));
      issues = gates.flatMap((gate) => gate.issues);
    }

    if (issues.length === 0) {
      return NextResponse.json(
        { error: "No gate issues to revise. Re-check the post first." },
        { status: 409 },
      );
    }

    const draft = await reviseDraft({
      draft: draftContext.draft,
      issues,
      brief: draftContext.brief,
      profiles: draftContext.profiles,
      selected: draftContext.selected,
      runId: parsed.data.runId,
    });

    const gates = await evaluateDraft(
      toGateContext({ ...draftContext, draft }),
      { runId: parsed.data.runId },
    );
    await persistGates(draft.id, gates);

    return NextResponse.json({
      draft,
      gates,
      revisedFrom: draftContext.draft.id,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Revision failed.";
    return NextResponse.json(
      { error: message },
      { status: /not found/i.test(message) ? 404 : 500 },
    );
  }
}
