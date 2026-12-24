import { z } from "zod";

/**
 * Environment access is lazy on purpose: `next build` runs without secrets,
 * and tests import modules that transitively touch this file.
 */
const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
  APP_PASSWORD_HASH: z.string().min(1, "APP_PASSWORD_HASH is required"),

  // Optional: the Settings UI can supply these instead. Resolution happens in
  // src/lib/ai/config.ts so a missing key fails at generation time, not boot.
  LLM_API_KEY: z.string().optional(),
  LLM_BASE_URL: z.string().url().default("https://api.deepseek.com/v1"),
  LLM_MODEL_STRONG: z.string().default("deepseek-v4-pro"),
  LLM_MODEL_CHEAP: z.string().default("deepseek-flash"),


  GITHUB_FEEDBACK_TOKEN: z.string().optional(),
  GITHUB_FEEDBACK_REPO: z.string().optional(),

  APP_URL: z.string().url().default("http://localhost:3000"),
});

export type ServerEnv = z.infer<typeof envSchema>;

let cached: ServerEnv | null = null;

export function getEnv(): ServerEnv {
  if (cached) return cached;

  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${details}`);
  }

  cached = parsed.data;
  return cached;
}

/** Test helper: drops the memoised environment. */
export function resetEnvCache(): void {
  cached = null;
}
