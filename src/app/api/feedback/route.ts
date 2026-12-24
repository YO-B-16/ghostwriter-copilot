import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db/client";
import { feedback } from "@/db/schema";

const bodySchema = z.object({
  message: z.string().min(5).max(4_000),
  context: z.record(z.string(), z.unknown()).optional(),
});

/**
 * In-app issue reporting. Stored locally even when GitHub is not configured,
 * so the deployment always has a working feedback channel.
 */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid feedback." }, { status: 400 });
  }

  const { message, context } = parsed.data;
  const token = process.env.GITHUB_FEEDBACK_TOKEN;
  const repo = process.env.GITHUB_FEEDBACK_REPO;

  let issueUrl: string | null = null;

  if (token && repo) {
    try {
      const response = await fetch(
        `https://api.github.com/repos/${repo}/issues`,
        {
          method: "POST",
          headers: {
            authorization: `Bearer ${token}`,
            accept: "application/vnd.github+json",
            "content-type": "application/json",
          },
          body: JSON.stringify({
            title: `[feedback] ${message.slice(0, 60)}`,
            body: [
              message,
              "",
              "---",
              "```json",
              JSON.stringify(context ?? {}, null, 2),
              "```",
            ].join("\n"),
            labels: ["feedback"],
          }),
        },
      );

      if (response.ok) {
        const payload = (await response.json()) as { html_url?: string };
        issueUrl = payload.html_url ?? null;
      }
    } catch {
      // Fall through: local storage is the source of truth.
    }
  }

  try {
    const db = getDb();
    await db.insert(feedback).values({
      message,
      context: context ?? {},
      githubIssueUrl: issueUrl,
    });
  } catch {
    if (!issueUrl) {
      return NextResponse.json(
        { error: "Feedback could not be stored." },
        { status: 503 },
      );
    }
  }

  return NextResponse.json({ ok: true, issueUrl });
}
