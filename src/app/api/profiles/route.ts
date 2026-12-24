import { NextResponse } from "next/server";
import { listProfiles } from "@/lib/profiles/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await listProfiles();
    return NextResponse.json({ profiles: rows });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Could not load profiles.",
        detail: error instanceof Error ? error.message : "unknown",
      },
      { status: 503 },
    );
  }
}
