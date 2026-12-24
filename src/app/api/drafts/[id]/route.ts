import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db/client";
import { drafts } from "@/db/schema";
import { loadDraftContext, toGateContext } from "@/lib/pipeline/draft-context";
import { evaluateDraft, persistGates } from "@/lib/pipeline/evaluate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 180;

const bodySchema = z.object({
  content: z.string().min(20).max(6_000),
});

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Content is required (20–6000 characters)." },
      { status: 400 },
    );
  }

  try {
    const draftContext = await loadDraftContext(id);

    const [created] = await getDb()
      .insert(drafts)
      .values({
        briefId: draftContext.draft.briefId,
        variant: draftContext.draft.variant,
        content: parsed.data.content.trim(),
        claims: [],
        model: "manual_edit",
        revision: draftContext.draft.revision + 1,
        parentDraftId: draftContext.draft.id,
        status: "draft",
      })
      .returning();

    const gates = await evaluateDraft(
      toGateContext({ ...draftContext, draft: created }),
    );
    await persistGates(created.id, gates);

    return NextResponse.json({ draft: created, gates });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Edit failed.";
    return NextResponse.json(
      { error: message },
      { status: /not found/i.test(message) ? 404 : 500 },
    );
  }
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  try {
    const rows = await getDb()
      .select()
      .from(drafts)
      .where(eq(drafts.id, id))
      .limit(1);
    if (!rows[0]) {
      return NextResponse.json({ error: "Draft not found." }, { status: 404 });
    }
    return NextResponse.json({ draft: rows[0] });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Could not load the draft.",
        detail: error instanceof Error ? error.message : "unknown",
      },
      { status: 500 },
    );
  }
}
