import { getDb } from "@/db/client";
import { llmCalls } from "@/db/schema";
import type { Completion } from "./provider";

type UsageSource = Pick<Completion, "model" | "usage" | "latencyMs">;

/**
 * Logging must never break a generation run. A failed insert is reported to
 * the server log and swallowed.
 */
export async function recordLlmCall(
  operation: string,
  completion: UsageSource,
  metadata: Record<string, unknown> = {},
): Promise<void> {
  try {
    await getDb().insert(llmCalls).values({
      operation,
      model: completion.model,
      promptTokens: completion.usage.promptTokens,
      completionTokens: completion.usage.completionTokens,
      reasoningTokens: completion.usage.reasoningTokens,
      costUsd: completion.usage.costUsd,
      latencyMs: completion.latencyMs,
      metadata: { ...metadata, costKnown: completion.usage.costKnown },
    });
  } catch (error) {
    console.error("[llm-ledger] failed to record call", error);
  }
}
