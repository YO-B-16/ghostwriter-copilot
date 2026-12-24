import { NextResponse } from "next/server";
import { getChatMessages, getChatSession } from "@/lib/chat/service";
import { getProfile } from "@/lib/profiles/service";
import { scoreCompleteness } from "@/lib/profiles/completeness";
import { emptyProfile, type ProfileType } from "@/lib/schemas/profiles";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  try {
    const session = await getChatSession(id);
    if (!session) {
      return NextResponse.json({ error: "Session not found." }, { status: 404 });
    }

    const messages = await getChatMessages(id);

    let completeness = null;
    if (session.mode === "interview" && session.profileType) {
      const type = session.profileType as ProfileType;
      const profile = await getProfile(type);
      completeness = scoreCompleteness(
        type,
        profile?.json ?? emptyProfile(type),
      );
    }

    return NextResponse.json({
      session,
      messages,
      completeness,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Could not load the session.",
        detail: error instanceof Error ? error.message : "unknown",
      },
      { status: 500 },
    );
  }
}
