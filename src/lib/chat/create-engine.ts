import { count, desc, eq } from "drizzle-orm";
import { getActiveIdentityId } from "@/lib/identity/service";
import type { ChatMessage, ToolCall, ToolDefinition } from "@/lib/ai/provider";
import { completeWithTools } from "@/lib/ai/provider";
import { recordLlmCall } from "@/lib/ai/ledger";
import { getDb } from "@/db/client";
import { atoms, sources, type ChatSession } from "@/db/schema";
import { generatePosts } from "@/lib/pipeline/run";
import type { Channel, Purpose } from "@/lib/policy/purposes";
import type { ToolEvent, TurnResult } from "@/lib/interview/engine";
import type { ChatPostArtifact } from "./artifacts";

const tools: ToolDefinition[] = [
  {
    type: "function",
    function: {
      name: "list_sources",
      description:
        "List stored sources with their atom count. Use this before asking the user to pick one.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "generate_post",
      description:
        "Run the full generation pipeline for one source: brief, draft, gates and one revision. Returns the posts and their gate results.",
      parameters: {
        type: "object",
        properties: {
          sourceId: { type: "string", description: "Exact source ID from list_sources." },
          purpose: { type: "string", enum: ["attract", "nurture", "convert"] },
          channel: { type: "string", enum: ["linkedin", "x"] },
          variants: { type: "integer", minimum: 1, maximum: 3 },
        },
        required: ["sourceId", "purpose", "channel"],
      },
    },
  },
];

const SYSTEM = `You are the generation copilot inside a ghostwriting system.

You can list sources and run the generation pipeline. You cannot write posts yourself; the pipeline writes them from the five context profiles and the extracted atoms.

Rules:
1. If the user has not chosen a source, call list_sources and show the options with their atom counts.
2. Ask for purpose (attract, nurture, convert) and channel (linkedin, x) if missing. Default to attract and linkedin only if the user says "you choose".
3. Never invent a source ID.
4. After generate_post returns, present: the brief angle, the gate verdicts, and each post verbatim. Do not rewrite or "improve" the posts.
5. If a gate failed, say so plainly and quote the issue.
6. Keep your own commentary short. The posts are the deliverable.
7. Call one tool at a time and read each result before the next call. If generate_post fails, call list_sources and retry once with an exact ID.
8. After a successful generate_post, present the posts from the tool result. Do not replace them with your own text.`;

async function listSources() {
  const identityId = await getActiveIdentityId();
  const rows = await getDb()
    .select({
      id: sources.id,
      title: sources.title,
      kind: sources.kind,
      atoms: count(atoms.id),
    })
    .from(sources)
    .leftJoin(atoms, eq(atoms.sourceId, sources.id))
    .where(eq(sources.identityId, identityId))
    .groupBy(sources.id, sources.title, sources.kind)
    .orderBy(desc(sources.createdAt))
    .limit(20);

  return rows;
}

async function executeTool(call: ToolCall): Promise<{ result: unknown; event: ToolEvent }> {
  let args: Record<string, unknown> = {};
  try {
    args = call.function.arguments
      ? (JSON.parse(call.function.arguments) as Record<string, unknown>)
      : {};
  } catch {
    return {
      result: { ok: false, error: "Arguments were not valid JSON." },
      event: { name: call.function.name, ok: false, label: "Invalid arguments" },
    };
  }

  if (call.function.name === "list_sources") {
    const rows = await listSources();
    return {
      result: { ok: true, sources: rows },
      event: {
        name: call.function.name,
        ok: true,
        label: `${rows.length} source${rows.length === 1 ? "" : "s"} listed`,
      },
    };
  }

  if (call.function.name !== "generate_post") {
    return {
      result: { ok: false, error: `Unknown tool: ${call.function.name}` },
      event: { name: call.function.name, ok: false, label: "Unknown tool" },
    };
  }

  const sourceId = typeof args.sourceId === "string" ? args.sourceId : "";

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sourceId)) {
    return {
      result: {
        ok: false,
        error: "sourceId must be an exact UUID from list_sources.",
      },
      event: {
        name: call.function.name,
        ok: false,
        label: "Invalid source ID",
        detail: "Use an exact UUID from list_sources.",
      },
    };
  }
  const purpose = args.purpose as Purpose;
  const channel = args.channel as Channel;
  const variants =
    typeof args.variants === "number" ? Math.min(Math.max(args.variants, 1), 3) : 1;

  if (!sourceId) {
    return {
      result: { ok: false, error: "sourceId is required. Call list_sources first." },
      event: { name: call.function.name, ok: false, label: "Missing source" },
    };
  }
  if (!["attract", "nurture", "convert"].includes(purpose)) {
    return {
      result: { ok: false, error: "purpose must be attract, nurture or convert." },
      event: { name: call.function.name, ok: false, label: "Invalid purpose" },
    };
  }
  if (!["linkedin", "x"].includes(channel)) {
    return {
      result: { ok: false, error: "channel must be linkedin or x." },
      event: { name: call.function.name, ok: false, label: "Invalid channel" },
    };
  }

  try {
    const run = await generatePosts({ sourceId, purpose, channel, variants });
    const summary = run.results.map((result) => ({
      variant: result.draft.variant,
      revision: result.draft.revision,
      content: result.draft.content,
      gates: result.gates.map((gate) => ({
        gate: gate.gate,
        verdict: gate.verdict,
        score: gate.score ?? null,
        issues: gate.issues.slice(0, 3),
      })),
    }));

    const artifact: ChatPostArtifact = {
      kind: "posts",
      runId: run.runId,
      brief: {
        angle: run.brief.angle,
        claim: run.brief.coreClaim,
        cta: run.brief.cta ?? "",
      },
      variants: summary,
    };

    return {
      result: { ok: true, ...artifact },
      event: {
        name: call.function.name,
        ok: true,
        label: `${summary.length} post${summary.length === 1 ? "" : "s"} · run ${run.runId.slice(0, 8)}`,
        artifact,
      },
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Generation failed.";
    return {
      result: { ok: false, error: message },
      event: {
        name: call.function.name,
        ok: false,
        label: "Generation failed",
        detail: message.slice(0, 200),
      },
    };
  }
}

export async function runCreateTurn(input: {
  session: ChatSession;
  history: ChatMessage[];
  userContent: string | null;
}): Promise<TurnResult> {
  const { session, history, userContent } = input;

  const messages: ChatMessage[] = [
    { role: "system", content: SYSTEM },
    ...history,
    userContent
      ? { role: "user", content: userContent }
      : {
          role: "user",
          content:
            "Begin. Greet the user briefly, list the available sources with their atom counts, and ask what they want to create.",
        },
  ];

  const toolEvents: ToolEvent[] = [];
  let lastText = "";

  function finalText(modelText: string | null): string {
    const generated = toolEvents.filter((event) => event.artifact);
    if (generated.length > 0) {
      const posts = generated.flatMap((event) => event.artifact?.variants ?? []);
      const failing = posts.filter((post) =>
        post.gates.some((gate) => gate.verdict === "fail"),
      ).length;
      return [
        `Generated ${posts.length} post${posts.length === 1 ? "" : "s"} below.`,
        failing > 0
          ? `${failing} failed at least one gate; the issues are listed under the draft.`
          : "All gates passed or warned.",
      ].join(" ");
    }
    return modelText?.trim() || "What would you like to create?";
  }

  for (let iteration = 0; iteration < 3; iteration += 1) {
    const response = await completeWithTools(messages, tools, {
      tier: "strong",
      temperature: 0.5,
      maxTokens: 2_000,
      thinking: "disabled",
      timeoutMs: 300_000,
    });

    await recordLlmCall("create_chat", response, {
      sessionId: session.id,
      iteration,
    });

    if (response.content) lastText = response.content;

    if (response.toolCalls.length === 0) {
      return {
        text: finalText(response.content),
        toolEvents,
        completeness: null,
      };
    }

    messages.push({
      role: "assistant",
      content: response.content ?? "",
      toolCalls: response.toolCalls,
    });

    for (const call of response.toolCalls) {
      const executed = await executeTool(call);
      toolEvents.push(executed.event);
      messages.push({
        role: "tool",
        toolCallId: call.id,
        name: call.function.name,
        content: JSON.stringify(executed.result),
      });
    }
  }

  return {
    text: finalText(lastText),
    toolEvents,
    completeness: null,
  };
}
