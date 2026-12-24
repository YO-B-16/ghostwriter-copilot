import { NextResponse } from "next/server";
import { z } from "zod";
import { setActiveIdentity } from "@/lib/identity/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({ id: z.string().uuid() });

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid identity." }, { status: 400 });
  }

  try {
    await setActiveIdentity(parsed.data.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not switch." },
      { status: 404 },
    );
  }
}
