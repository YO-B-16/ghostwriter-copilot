import { z } from "zod";
import { channelSchema, purposeSchema } from "@/lib/policy/purposes";

export const awarenessLevelSchema = z.enum([
  "unaware",
  "problem_aware",
  "solution_aware",
  "product_aware",
  "most_aware",
]);

export const postBriefSchema = z.object({
  purpose: z.enum(purposeSchema),
  channel: z.enum(channelSchema),
  icpSegment: z.string().min(1),
  awarenessLevel: awarenessLevelSchema,
  angle: z.string().min(1),
  coreClaim: z.string().min(1),
  proofAtomIds: z.array(z.string()).default([]),
  cta: z.string().min(1),
  toneNotes: z.string().default(""),
  constraints: z.object({
    maxChars: z.number().int().positive(),
    maxHashtags: z.number().int().nonnegative(),
    maxLinks: z.number().int().nonnegative(),
  }),
  forbiddenMoves: z.array(z.string()).default([]),
});

export type PostBrief = z.infer<typeof postBriefSchema>;

export const draftOutputSchema = z.object({
  variants: z
    .array(
      z.object({
        content: z.string().min(1),
        angle: z.string().min(1),
        claims: z.array(z.string()).default([]),
      }),
    )
    .min(1)
    .max(5),
});

export const gateJudgementSchema = z.object({
  verdict: z.enum(["pass", "warn", "fail"]),
  score: z.number().min(0).max(1),
  issues: z.array(z.string()).default([]),
  evidence: z.array(z.string()).default([]),
});
