import { NextResponse } from "next/server";
import { and, count, eq } from "drizzle-orm";
import { getActiveIdentityId } from "@/lib/identity/service";
import { getDb } from "@/db/client";
import { atoms, sources } from "@/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  try {
    const db = getDb();
    const identityId = await getActiveIdentityId();
    const rows = await db
      .select()
      .from(sources)
      .where(and(eq(sources.id, id), eq(sources.identityId, identityId)))
      .limit(1);
    const source = rows[0];

    if (!source) {
      return NextResponse.json({ error: "Source not found." }, { status: 404 });
    }

    const [atomCount] = await db
      .select({ value: count() })
      .from(atoms)
      .where(eq(atoms.sourceId, id));

    return NextResponse.json({
      source,
      atomCount: atomCount?.value ?? 0,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Could not load the source.",
        detail: error instanceof Error ? error.message : "unknown",
      },
      { status: 500 },
    );
  }
}
