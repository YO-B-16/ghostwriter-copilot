import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db/client";
import { profiles } from "@/db/schema";
import {
  createIdentity,
  listIdentities,
  setActiveIdentity,
} from "@/lib/identity/service";
import { PERSONAS } from "@/lib/personas";
import {
  emptyProfile,
  profileTypeSchema,
  type ProfileType,
} from "@/lib/schemas/profiles";
import { activateProfile, saveProfile } from "@/lib/profiles/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  name: z.string().min(2).max(80),
  company: z.string().max(120).optional(),
  from: z.string().max(60).optional(),
});

export async function GET() {
  try {
    return NextResponse.json({ identities: await listIdentities() });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Could not load identities.",
        detail: error instanceof Error ? error.message : "unknown",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Name is required (2–80 characters)." },
      { status: 400 },
    );
  }

  const from = parsed.data.from?.trim() || "blank";
  const persona = from !== "blank" ? PERSONAS[from] : null;

  if (from !== "blank" && !persona) {
    return NextResponse.json({ error: "Unknown persona." }, { status: 400 });
  }

  try {
    const identity = await createIdentity({
      name: parsed.data.name,
      company: parsed.data.company,
      metadata: persona
        ? { synthetic: true, persona: persona.id }
        : {},
    });

    if (persona) {
      for (const type of profileTypeSchema.options) {
        await saveProfile(
          type as ProfileType,
          persona.profiles[type as ProfileType],
          `persona:${persona.id}`,
          identity.id,
        );
        await activateProfile(type as ProfileType, identity.id);
      }
    } else {
      await getDb()
        .insert(profiles)
        .values(
          profileTypeSchema.options.map((type) => ({
            identityId: identity.id,
            type,
            status: "draft" as const,
            completeness: 0,
            json: emptyProfile(type),
          })),
        );
    }

    await setActiveIdentity(identity.id);
    return NextResponse.json({ identity }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Could not create the identity.",
        detail: error instanceof Error ? error.message : "unknown",
      },
      { status: 500 },
    );
  }
}
