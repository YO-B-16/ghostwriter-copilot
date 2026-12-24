import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { appSettings, type AppSettings } from "@/db/schema";
import { decryptSecret, encryptSecret } from "./crypto";

export async function getSettingsRow(): Promise<AppSettings | null> {
  const rows = await getDb()
    .select()
    .from(appSettings)
    .where(eq(appSettings.id, 1))
    .limit(1);
  return rows[0] ?? null;
}

export type SettingsInput = {
  baseUrl: string;
  apiKey?: string | null;
  clearKey?: boolean;
  modelStrong: string;
  modelCheap: string;
  supportsThinking: boolean;
};

export async function saveSettings(input: SettingsInput): Promise<AppSettings> {
  const existing = await getSettingsRow();

  const encrypted = input.clearKey
    ? null
    : input.apiKey && input.apiKey.trim().length > 0
      ? encryptSecret(input.apiKey.trim())
      : (existing?.llmApiKeyEncrypted ?? null);

  const values = {
    llmBaseUrl: input.baseUrl.trim(),
    llmApiKeyEncrypted: encrypted,
    llmModelStrong: input.modelStrong.trim(),
    llmModelCheap: input.modelCheap.trim(),
    llmSupportsThinking: input.supportsThinking,
    updatedAt: new Date(),
  };

  if (existing) {
    const [updated] = await getDb()
      .update(appSettings)
      .set(values)
      .where(eq(appSettings.id, 1))
      .returning();
    return updated;
  }

  const [created] = await getDb()
    .insert(appSettings)
    .values({ id: 1, ...values })
    .returning();
  return created;
}

export type PublicSettings = {
  source: "database" | "environment";
  baseUrl: string;
  modelStrong: string;
  modelCheap: string;
  supportsThinking: boolean;
  hasKey: boolean;
  keySource: "database" | "environment" | "missing";
};

export async function getPublicSettings(): Promise<PublicSettings> {
  let row: AppSettings | null = null;
  try {
    row = await getSettingsRow();
  } catch {
    row = null;
  }

  const envKey = process.env.LLM_API_KEY;
  const storedKey = row?.llmApiKeyEncrypted;

  return {
    source: row?.llmBaseUrl ? "database" : "environment",
    baseUrl: row?.llmBaseUrl ?? process.env.LLM_BASE_URL ?? "https://api.deepseek.com/v1",
    modelStrong:
      row?.llmModelStrong ?? process.env.LLM_MODEL_STRONG ?? "deepseek-v4-pro",
    modelCheap:
      row?.llmModelCheap ?? process.env.LLM_MODEL_CHEAP ?? "deepseek-flash",
    supportsThinking:
      row?.llmSupportsThinking ??
      (process.env.LLM_SUPPORTS_THINKING !== "false"),
    hasKey: Boolean(storedKey || envKey),
    keySource: storedKey ? "database" : envKey ? "environment" : "missing",
  };
}

/** Used by connection tests; throws if the stored key cannot be decrypted. */
export async function getStoredApiKey(): Promise<string | null> {
  const row = await getSettingsRow();
  if (!row?.llmApiKeyEncrypted) return null;
  return decryptSecret(row.llmApiKeyEncrypted);
}
