import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { drafts } from "@/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  const [updated] = await getDb()
    .update(drafts)
    .set({ status: "approved", approvedAt: new Date() })
    .where(eq(drafts.id, id))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Draft not found." }, { status: 404 });
  }

  return NextResponse.json({ draft: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  const [updated] = await getDb()
    .update(drafts)
    .set({ status: "draft", approvedAt: null })
    .where(eq(drafts.id, id))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Draft not found." }, { status: 404 });
  }

  return NextResponse.json({ draft: updated });
}
