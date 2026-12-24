import { NextResponse } from "next/server";
import {
  activateProfile,
  ProfileIncompleteError,
  ProfileNotFoundError,
} from "@/lib/profiles/service";
import { profileTypeSchema } from "@/lib/schemas/profiles";

type RouteContext = { params: Promise<{ type: string }> };

export async function POST(_request: Request, context: RouteContext) {
  const { type } = await context.params;
  const parsedType = profileTypeSchema.safeParse(type);

  if (!parsedType.success) {
    return NextResponse.json({ error: "Unknown profile type." }, { status: 404 });
  }

  try {
    const result = await activateProfile(parsedType.data);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ProfileIncompleteError) {
      return NextResponse.json(
        {
          error: "Profile is below the 80% activation threshold.",
          completeness: error.report,
        },
        { status: 409 },
      );
    }
    if (error instanceof ProfileNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    return NextResponse.json(
      {
        error: "Could not activate the profile.",
        detail: error instanceof Error ? error.message : "unknown",
      },
      { status: 500 },
    );
  }
}
