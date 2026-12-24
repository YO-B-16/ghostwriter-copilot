import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getProfile,
  ProfileValidationError,
  saveProfile,
} from "@/lib/profiles/service";
import { scoreCompleteness } from "@/lib/profiles/completeness";
import { profileTypeSchema } from "@/lib/schemas/profiles";

const bodySchema = z.object({
  json: z.record(z.string(), z.unknown()),
  reason: z.string().max(500).optional(),
});

type RouteContext = { params: Promise<{ type: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { type } = await context.params;
  const parsedType = profileTypeSchema.safeParse(type);

  if (!parsedType.success) {
    return NextResponse.json({ error: "Unknown profile type." }, { status: 404 });
  }

  const profile = await getProfile(parsedType.data);
  if (!profile) {
    return NextResponse.json(
      { error: "Profile not created yet.", type: parsedType.data },
      { status: 404 },
    );
  }

  return NextResponse.json({
    profile,
    completeness: scoreCompleteness(parsedType.data, profile.json),
  });
}

export async function PUT(request: Request, context: RouteContext) {
  const { type } = await context.params;
  const parsedType = profileTypeSchema.safeParse(type);

  if (!parsedType.success) {
    return NextResponse.json({ error: "Unknown profile type." }, { status: 404 });
  }

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json(
      { error: "Expected { json, reason? }." },
      { status: 400 },
    );
  }

  try {
    const result = await saveProfile(
      parsedType.data,
      body.data.json,
      body.data.reason,
    );
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ProfileValidationError) {
      return NextResponse.json(
        { error: "Schema validation failed.", details: error.errors },
        { status: 422 },
      );
    }
    return NextResponse.json(
      {
        error: "Could not save the profile.",
        detail: error instanceof Error ? error.message : "unknown",
      },
      { status: 500 },
    );
  }
}
