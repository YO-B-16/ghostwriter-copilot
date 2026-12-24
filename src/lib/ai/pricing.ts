export type ModelPrice = {
  input: number;
  output: number;
  note?: string;
};

/**
 * Built-in reference prices in USD per 1M tokens. Prices belong to the model,
 * not to the operator, so they are not configurable. Update this table when a
 * provider changes its pricing.
 */
export const MODEL_PRICES: Record<string, ModelPrice> = {
  "deepseek-v4-pro": {
    input: 0.55,
    output: 2.19,
    note: "Reference DeepSeek V4 pricing",
  },
  "deepseek-flash": { input: 0.14, output: 0.55 },
  "gpt-4.1": { input: 2, output: 8 },
  "gpt-4.1-mini": { input: 0.4, output: 1.6 },
  "llama3.1": { input: 0, output: 0, note: "Local model" },
};

export function priceFor(model: string): ModelPrice | null {
  if (MODEL_PRICES[model]) return MODEL_PRICES[model];
  const prefix = Object.keys(MODEL_PRICES).find((key) => model.startsWith(key));
  return prefix ? MODEL_PRICES[prefix] : null;
}

export function estimateCost(
  model: string,
  promptTokens: number,
  completionTokens: number,
): { costUsd: number; known: boolean } {
  const price = priceFor(model);
  if (!price) return { costUsd: 0, known: false };
  return {
    costUsd:
      (promptTokens / 1_000_000) * price.input +
      (completionTokens / 1_000_000) * price.output,
    known: true,
  };
}
