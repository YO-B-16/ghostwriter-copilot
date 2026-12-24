import { decryptSecret } from "@/lib/settings/crypto";
import { getSettingsRow } from "@/lib/settings/service";

export type LlmConfig = {
  baseUrl: string;
  apiKey: string;
  modelStrong: string;
  modelCheap: string;
  supportsThinking: boolean;
};

/**
 * Database settings take precedence over environment variables, so an operator
 * can bring their own provider without redeploying. The API key is decrypted
 * only in memory.
 */
export async function getLlmConfig(): Promise<LlmConfig> {
  let row = null;
  try {
    row = await getSettingsRow();
  } catch {
    row = null;
  }

  let apiKey = process.env.LLM_API_KEY ?? "";
  if (row?.llmApiKeyEncrypted) {
    try {
      apiKey = decryptSecret(row.llmApiKeyEncrypted);
    } catch {
      throw new Error(
        "The stored API key could not be decrypted. Re-save it in Settings.",
      );
    }
  }

  if (!apiKey) {
    throw new Error(
      "No LLM API key configured. Add one in Settings or set LLM_API_KEY.",
    );
  }

  return {
    baseUrl:
      row?.llmBaseUrl ?? process.env.LLM_BASE_URL ?? "https://api.deepseek.com/v1",
    apiKey,
    modelStrong:
      row?.llmModelStrong ?? process.env.LLM_MODEL_STRONG ?? "deepseek-v4-pro",
    modelCheap:
      row?.llmModelCheap ?? process.env.LLM_MODEL_CHEAP ?? "deepseek-flash",
    supportsThinking:
      row?.llmSupportsThinking ??
      (process.env.LLM_SUPPORTS_THINKING !== "false"),
  };
}
