import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getActiveIdentityId } from "@/lib/identity/service";
import { z } from "zod";
import { getDb } from "@/db/client";
import { sources } from "@/db/schema";
import { ingestSource } from "@/lib/ingest";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  mode: z.enum(["paste", "url", "youtube"]),
  text: z.string().max(600_000).optional(),
  url: z.string().max(2_000).optional(),
  title: z.string().max(300).optional(),
});

export async function GET() {
  try {
    const identityId = await getActiveIdentityId();
    const rows = await getDb()
      .select()
      .from(sources)
      .where(eq(sources.identityId, identityId))
      .orderBy(desc(sources.createdAt))
      .limit(50);

    return NextResponse.json({ sources: rows });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Could not load sources.",
        detail: error instanceof Error ? error.message : "unknown",
      },
      { status: 503 },
    );
  }
}

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const result = await ingestSource(parsed.data);
    return NextResponse.json(result, { status: result.duplicate ? 200 : 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Ingestion failed.";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
