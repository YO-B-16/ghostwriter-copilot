import { z } from "zod";
import { getLlmConfig, type LlmConfig } from "@/lib/ai/config";
import { estimateCost } from "@/lib/ai/pricing";

export type ChatRole = "system" | "user" | "assistant" | "tool";

export type ToolCall = {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
};

export type ToolDefinition = {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
};

export type ChatMessage = {
  role: ChatRole;
  content: string | null;
  toolCalls?: ToolCall[];
  toolCallId?: string;
  name?: string;
};

export type CompletionOptions = {
  /** Use the cheap model unless the task needs frontier reasoning. */
  tier?: "cheap" | "strong";
  temperature?: number;
  maxTokens?: number;
  /** Ask the provider for a JSON object response. */
  json?: boolean;
  /**
   * DeepSeek V4 reasons before answering. Mechanical tasks (extraction,
   * formatting checks) are cheaper and more predictable with thinking off;
   * judgment tasks (drafting, critique) keep it on.
   */
  thinking?: "disabled" | "enabled";
  timeoutMs?: number;
  signal?: AbortSignal;
  /** Test overrides; normal calls resolve from settings/env. */
  configOverride?: LlmConfig;
};

export type Usage = {
  promptTokens: number;
  completionTokens: number;
  reasoningTokens: number;
  costUsd: number;
  costKnown: boolean;
};

export type Completion = {
  text: string;
  model: string;
  usage: Usage;
  latencyMs: number;
};

export class LlmError extends Error {
  readonly status: number;
  readonly body: string;

  constructor(message: string, status: number, body: string) {
    super(message);
    this.name = "LlmError";
    this.status = status;
    this.body = body;
  }
}

const usageSchema = z.object({
  prompt_tokens: z.number().int().nonnegative(),
  completion_tokens: z.number().int().nonnegative(),
  completion_tokens_details: z
    .object({ reasoning_tokens: z.number().int().nonnegative().optional() })
    .optional(),
});

const providerResponseSchema = z.object({
  model: z.string().optional(),
  choices: z
    .array(
      z.object({
        message: z.object({ content: z.string().nullable() }),
        finish_reason: z.string().optional(),
      }),
    )
    .min(1),
  usage: usageSchema.optional(),
});

function chatCompletionsUrl(baseUrl: string): string {
  const trimmed = baseUrl.replace(/\/+$/, "");
  return trimmed.endsWith("/chat/completions")
    ? trimmed
    : `${trimmed}/chat/completions`;
}

export async function complete(
  messages: ChatMessage[],
  options: CompletionOptions = {},
): Promise<Completion> {
  const config = options.configOverride ?? (await getLlmConfig());
  const model =
    options.tier === "cheap" ? config.modelCheap : config.modelStrong;
  const startedAt = Date.now();

  const timeout = AbortSignal.timeout(options.timeoutMs ?? 120_000);
  const signal = options.signal
    ? AbortSignal.any([options.signal, timeout])
    : timeout;

  const response = await fetch(chatCompletionsUrl(config.baseUrl), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: options.temperature ?? 0.4,
      max_tokens: options.maxTokens ?? 4096,
      ...(options.json ? { response_format: { type: "json_object" } } : {}),
      ...(options.thinking && config.supportsThinking
        ? { thinking: { type: options.thinking } }
        : {}),
    }),
    signal,
  });

  const body = await response.text();

  if (!response.ok) {
    throw new LlmError(
      `LLM request failed with ${response.status}`,
      response.status,
      body.slice(0, 2_000),
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    throw new LlmError("LLM returned a non-JSON body", 502, body.slice(0, 2_000));
  }

  const parsed = providerResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new LlmError(
      "LLM response did not match the expected shape",
      502,
      parsed.error.message,
    );
  }

  const content = parsed.data.choices[0]?.message.content;
  if (content == null) {
    throw new LlmError("LLM returned an empty completion", 502, body.slice(0, 2_000));
  }

  const promptTokens = parsed.data.usage?.prompt_tokens ?? 0;
  const completionTokens = parsed.data.usage?.completion_tokens ?? 0;
  const reasoningTokens =
    parsed.data.usage?.completion_tokens_details?.reasoning_tokens ?? 0;

  return {
    text: content,
    model: parsed.data.model ?? model,
    usage: {
      promptTokens,
      completionTokens,
      reasoningTokens,
      costUsd: estimateCost(model, promptTokens, completionTokens).costUsd,
      costKnown: estimateCost(model, promptTokens, completionTokens).known,
    },
    latencyMs: Date.now() - startedAt,
  };
}

const toolResponseSchema = z.object({
  model: z.string().optional(),
  choices: z
    .array(
      z.object({
        message: z.object({
          content: z.string().nullable().optional(),
          tool_calls: z
            .array(
              z.object({
                id: z.string(),
                type: z.literal("function"),
                function: z.object({
                  name: z.string(),
                  arguments: z.string(),
                }),
              }),
            )
            .optional(),
        }),
        finish_reason: z.string().optional(),
      }),
    )
    .min(1),
  usage: usageSchema.optional(),
});

export type AssistantTurn = {
  content: string | null;
  toolCalls: ToolCall[];
  model: string;
  usage: Usage;
  latencyMs: number;
  finishReason: string | null;
};

function toProviderMessages(messages: ChatMessage[]) {
  return messages.map((message) => ({
    role: message.role,
    content: message.content,
    ...(message.toolCalls ? { tool_calls: message.toolCalls } : {}),
    ...(message.toolCallId ? { tool_call_id: message.toolCallId } : {}),
    ...(message.name ? { name: message.name } : {}),
  }));
}

/**
 * One tool-calling completion. The caller owns the tool loop so that each
 * execution can be validated, persisted and shown to the user.
 */
export async function completeWithTools(
  messages: ChatMessage[],
  tools: ToolDefinition[],
  options: CompletionOptions = {},
): Promise<AssistantTurn> {
  const config = options.configOverride ?? (await getLlmConfig());
  const model =
    options.tier === "cheap" ? config.modelCheap : config.modelStrong;
  const startedAt = Date.now();
  const timeout = AbortSignal.timeout(options.timeoutMs ?? 120_000);
  const signal = options.signal
    ? AbortSignal.any([options.signal, timeout])
    : timeout;

  const response = await fetch(chatCompletionsUrl(config.baseUrl), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: toProviderMessages(messages),
      tools,
      tool_choice: "auto",
      parallel_tool_calls: false,
      temperature: options.temperature ?? 0.5,
      max_tokens: options.maxTokens ?? 2_000,
      ...(options.thinking && config.supportsThinking
        ? { thinking: { type: options.thinking } }
        : {}),
    }),
    signal,
  });

  const body = await response.text();

  if (!response.ok) {
    throw new LlmError(
      `LLM request failed with ${response.status}`,
      response.status,
      body.slice(0, 2_000),
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    throw new LlmError("LLM returned a non-JSON body", 502, body.slice(0, 2_000));
  }

  const parsed = toolResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new LlmError(
      "LLM tool response did not match the expected shape",
      502,
      parsed.error.message,
    );
  }

  const choice = parsed.data.choices[0];
  const promptTokens = parsed.data.usage?.prompt_tokens ?? 0;
  const completionTokens = parsed.data.usage?.completion_tokens ?? 0;
  const reasoningTokens =
    parsed.data.usage?.completion_tokens_details?.reasoning_tokens ?? 0;

  return {
    content: choice.message.content ?? null,
    toolCalls: (choice.message.tool_calls ?? []) as ToolCall[],
    model: parsed.data.model ?? model,
    usage: {
      promptTokens,
      completionTokens,
      reasoningTokens,
      costUsd: estimateCost(model, promptTokens, completionTokens).costUsd,
      costKnown: estimateCost(model, promptTokens, completionTokens).known,
    },
    latencyMs: Date.now() - startedAt,
    finishReason: choice.finish_reason ?? null,
  };
}

/** Strips markdown fences and isolates the outermost JSON object/array. */
export function extractJson(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : raw).trim();

  const objectStart = candidate.indexOf("{");
  const arrayStart = candidate.indexOf("[");
  const starts = [objectStart, arrayStart].filter((index) => index >= 0);
  if (starts.length === 0) return candidate;

  const start = Math.min(...starts);
  const lastObject = candidate.lastIndexOf("}");
  const lastArray = candidate.lastIndexOf("]");
  const end = Math.max(lastObject, lastArray);

  return end > start ? candidate.slice(start, end + 1) : candidate.slice(start);
}

export type JsonCompletion<T> = {
  data: T;
  completion: Completion;
  repaired: boolean;
};

/**
 * Structured generation with exactly one self-repair attempt. More than one
 * retry hides provider instability and silently multiplies cost.
 */
export async function completeJson<T>(
  schema: z.ZodType<T>,
  messages: ChatMessage[],
  options: CompletionOptions = {},
): Promise<JsonCompletion<T>> {
  const first = await complete(messages, { ...options, json: true });
  const firstAttempt = schema.safeParse(safeParseJson(extractJson(first.text)));

  if (firstAttempt.success) {
    return { data: firstAttempt.data, completion: first, repaired: false };
  }

  const repairMessages: ChatMessage[] = [
    ...messages,
    { role: "assistant", content: first.text },
    {
      role: "user",
      content: [
        "Your previous answer did not match the required schema.",
        `Validation error: ${firstAttempt.error.message}`,
        "Return only valid JSON that satisfies the schema. No prose, no fences.",
      ].join("\n"),
    },
  ];

  const second = await complete(repairMessages, { ...options, json: true });
  const secondAttempt = schema.safeParse(safeParseJson(extractJson(second.text)));

  if (!secondAttempt.success) {
    throw new LlmError(
      `Structured output failed after one repair: ${secondAttempt.error.message}`,
      422,
      second.text.slice(0, 2_000),
    );
  }

  return {
    data: secondAttempt.data,
    completion: {
      ...second,
      usage: {
        promptTokens: first.usage.promptTokens + second.usage.promptTokens,
        completionTokens:
          first.usage.completionTokens + second.usage.completionTokens,
        reasoningTokens:
          first.usage.reasoningTokens + second.usage.reasoningTokens,
        costUsd: first.usage.costUsd + second.usage.costUsd,
        costKnown: first.usage.costKnown && second.usage.costKnown,
      },
      latencyMs: first.latencyMs + second.latencyMs,
    },
    repaired: true,
  };
}

function safeParseJson(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}
