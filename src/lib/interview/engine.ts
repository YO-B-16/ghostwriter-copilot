import type { ChatMessage, ToolCall, ToolDefinition } from "@/lib/ai/provider";
import { completeWithTools } from "@/lib/ai/provider";
import { recordLlmCall } from "@/lib/ai/ledger";
import { getDb } from "@/db/client";
import { chatSessions, type ChatSession } from "@/db/schema";
import { eq } from "drizzle-orm";
import { emptyProfile, parseProfile, PROFILE_LABELS, type ProfileType } from "@/lib/schemas/profiles";
import { getProfile, saveProfile } from "@/lib/profiles/service";
import { scoreCompleteness, type CompletenessReport } from "@/lib/profiles/completeness";
import { deepMerge } from "@/lib/interview/merge";
import { getGuides, nextMissingSection } from "@/lib/interview/state";
import { expectedFields } from "@/lib/interview/fields";

export type ToolEvent = {
  name: string;
  ok: boolean;
  label: string;
  detail?: string;
  artifact?: import("@/lib/chat/artifacts").ChatPostArtifact;
};

export type TurnResult = {
  text: string;
  toolEvents: ToolEvent[];
  completeness: CompletenessReport | null;
};

type SessionMetadata = {
  coveredSections?: string[];
  openQuestions?: string[];
  lastCompleteness?: number;
};

function metadataOf(session: ChatSession): SessionMetadata {
  return (session.metadata ?? {}) as SessionMetadata;
}

function capturedPreview(json: Record<string, unknown>, report: CompletenessReport): string {
  return report.covered
    .map((section) => {
      const value = JSON.stringify(json[section] ?? {});
      return `- ${section}: ${value.length > 420 ? `${value.slice(0, 420)}…` : value}`;
    })
    .join("\n");
}

function interviewSystemPrompt(
  type: ProfileType,
  json: Record<string, unknown>,
  report: CompletenessReport,
  openQuestions: string[],
): string {
  const guides = getGuides(type);
  const next = nextMissingSection(type, report.missing);
  const upcoming = guides
    .filter((guide) => report.missing.includes(guide.key))
    .slice(0, 3)
    .map(
      (guide) =>
        `### ${guide.key}\nObjective: ${guide.objective}\nExamples: ${guide.questions.join(" | ")}`,
    )
    .join("\n\n");

  return `You are the context-profile interviewer for the ${PROFILE_LABELS[type]}.

Your job is to build a profile rich enough that a ghostwriter could sound like this person and make defensible claims. You are not a biographer and you are not a coach.

RULES
1. One question at a time. Never list questions.
2. Ask for a specific instance before accepting an abstraction. If the answer is generic, ask for one concrete example and stop.
3. Save what you learn as you go with save_profile_section. After each user message, save every section that message gives you enough information for, before asking the next question. Send only the new fields; they are merged. Do not wait for a perfect section.
4. Save only what the user actually said. Never infer, complete or embellish.
5. Keep replies under 100 words: a short acknowledgement, then the next question.
6. Do not summarise the whole profile after every answer.
7. When coverage reaches 80%, read back a five-line summary of the most important claims and ask for corrections. Do not declare the profile finished; the user activates it.
8. If the user says something that belongs in another section, save it there.
9. If you cannot get a useful answer after two attempts, flag_open_question and move on.

CURRENT STATE
Coverage: ${report.percent}% (${report.covered.length} captured, ${report.missing.length} missing)
Captured sections:
${capturedPreview(json, report) || "- none yet"}
Open questions: ${openQuestions.length ? openQuestions.join(" | ") : "none"}

NEXT SECTION TO COVER
${next ? `${next.key}\nObjective: ${next.objective}\nUseful questions: ${next.questions.join(" | ")}\nExpected top-level fields (use these exact names): ${(expectedFields(type, next.key) ?? []).join(", ") || "(array section)"}` : "All sections are covered. Do a read-back and ask for corrections."}

UPCOMING SECTIONS
${upcoming || "none"}`;
}

const SAVE_TOOL = (sections: string[]): ToolDefinition => ({
  type: "function",
  function: {
    name: "save_profile_section",
    description:
      "Merge new fields into one section of the profile. Send only new or changed fields; existing fields are preserved. Never invent values.",
    parameters: {
      type: "object",
      properties: {
        section: { type: "string", enum: sections },
        content: {
          type: "object",
          description:
            "Partial section object. Use the exact field names listed by the interviewer for this section (e.g. identity.one_sentence_description, offers.ladder).",
        },
        note: {
          type: "string",
          description: "Short reason for the save, for the audit trail.",
        },
      },
      required: ["section", "content"],
    },
  },
});

const OPEN_QUESTION_TOOL: ToolDefinition = {
  type: "function",
  function: {
    name: "flag_open_question",
    description:
      "Record something important that is still unknown or unresolved, so a later session can return to it.",
    parameters: {
      type: "object",
      properties: { question: { type: "string" } },
      required: ["question"],
    },
  },
};

const ARRAY_SECTIONS = new Set(["personal_profile:contradictions", "marketing_strategy:pillars"]);

async function executeInterviewTool(
  call: ToolCall,
  type: ProfileType,
  session: ChatSession,
): Promise<{ result: unknown; event: ToolEvent }> {
  let args: Record<string, unknown>;
  try {
    args = JSON.parse(call.function.arguments) as Record<string, unknown>;
  } catch {
    return {
      result: { ok: false, error: "Arguments were not valid JSON." },
      event: { name: call.function.name, ok: false, label: "Invalid arguments" },
    };
  }

  if (call.function.name === "flag_open_question") {
    const question = typeof args.question === "string" ? args.question.trim() : "";
    if (question.length < 5) {
      return {
        result: { ok: false, error: "Question is too short." },
        event: { name: call.function.name, ok: false, label: "Question rejected" },
      };
    }

    const metadata = metadataOf(session);
    const openQuestions = Array.from(
      new Set([...(metadata.openQuestions ?? []), question]),
    );
    await getDb()
      .update(chatSessions)
      .set({ metadata: { ...metadata, openQuestions }, updatedAt: new Date() })
      .where(eq(chatSessions.id, session.id));

    return {
      result: { ok: true, openQuestions },
      event: { name: call.function.name, ok: true, label: `Open question: ${question.slice(0, 60)}` },
    };
  }

  if (call.function.name !== "save_profile_section") {
    return {
      result: { ok: false, error: `Unknown tool: ${call.function.name}` },
      event: { name: call.function.name, ok: false, label: "Unknown tool" },
    };
  }

  const section = typeof args.section === "string" ? args.section : "";
  const content = args.content;
  const validSections = getGuides(type).map((guide) => guide.key);

  if (!validSections.includes(section)) {
    return {
      result: { ok: false, error: `Unknown section: ${section}` },
      event: { name: call.function.name, ok: false, label: "Unknown section" },
    };
  }

  if (!content || typeof content !== "object" || Array.isArray(content)) {
    return {
      result: { ok: false, error: "content must be an object." },
      event: { name: call.function.name, ok: false, label: "Invalid content" },
    };
  }

  const isArraySection = ARRAY_SECTIONS.has(`${type}:${section}`);
  const expected = expectedFields(type, section);

  if (isArraySection) {
    if (!Array.isArray(content)) {
      return {
        result: {
          ok: false,
          error: `${section} must be an array. Send an array of items.`,
        },
        event: { name: call.function.name, ok: false, label: `${section} must be an array` },
      };
    }
  } else if (expected) {
    const provided = Object.keys(content as Record<string, unknown>);
    const matches = provided.filter((key) => expected.includes(key));
    if (matches.length === 0) {
      return {
        result: {
          ok: false,
          error: `None of the provided fields belong to ${section}. Use these exact top-level fields: ${expected.join(", ")}.`,
          provided,
        },
        event: {
          name: call.function.name,
          ok: false,
          label: `Rejected ${section}: wrong field names`,
        },
      };
    }
  }

  const existing = await getProfile(type);
  const base = existing?.json ?? emptyProfile(type);
  const merged = {
    ...base,
    [section]: deepMerge(base[section] ?? {}, content),
    metadata: {
      ...(base.metadata as Record<string, unknown> | undefined),
      last_updated: new Date().toISOString(),
    },
  };

  const parsed = parseProfile(type, merged);
  if (!parsed.ok) {
    return {
      result: { ok: false, error: "Schema validation failed.", details: parsed.errors },
      event: { name: call.function.name, ok: false, label: `Invalid ${section}` },
    };
  }

  const saved = await saveProfile(type, parsed.data, `interview:${section}`);
  const report = scoreCompleteness(type, saved.profile.json);
  const metadata = metadataOf(session);

  await getDb()
    .update(chatSessions)
    .set({
      metadata: {
        ...metadata,
        coveredSections: report.covered,
        lastCompleteness: report.percent,
      },
      updatedAt: new Date(),
    })
    .where(eq(chatSessions.id, session.id));

  return {
    result: {
      ok: true,
      section,
      completeness: report.percent,
      covered: report.covered,
      missing: report.missing,
    },
    event: {
      name: call.function.name,
      ok: true,
      label: `Saved ${section} · ${report.percent}%`,
    },
  };
}

export async function runInterviewTurn(input: {
  session: ChatSession;
  history: ChatMessage[];
  userContent: string | null;
}): Promise<TurnResult> {
  const { session, history, userContent } = input;
  const type = session.profileType;
  if (!type) throw new Error("Interview session has no profile type.");

  const existing = await getProfile(type);
  const json = existing?.json ?? emptyProfile(type);
  const report = scoreCompleteness(type, json);
  const metadata = metadataOf(session);
  const guides = getGuides(type);

  const messages: ChatMessage[] = [
    {
      role: "system",
      content: interviewSystemPrompt(type, json, report, metadata.openQuestions ?? []),
    },
    ...history,
    userContent
      ? { role: "user", content: userContent }
      : { role: "user", content: "Begin the interview. Ask your first question." },
  ];

  const tools = [SAVE_TOOL(guides.map((guide) => guide.key)), OPEN_QUESTION_TOOL];
  const toolEvents: ToolEvent[] = [];
  let lastText = "";

  for (let iteration = 0; iteration < 4; iteration += 1) {
    const response = await completeWithTools(messages, tools, {
      tier: "strong",
      temperature: 0.5,
      maxTokens: 1_500,
      thinking: "disabled",
    });

    await recordLlmCall("interview", response, {
      sessionId: session.id,
      profileType: type,
      iteration,
    });

    if (response.content) lastText = response.content;

    if (response.toolCalls.length === 0) {
      return {
        text: response.content?.trim() || "What's the next specific example that comes to mind?",
        toolEvents,
        completeness: scoreCompleteness(type, (await getProfile(type))?.json ?? json),
      };
    }

    messages.push({
      role: "assistant",
      content: response.content ?? "",
      toolCalls: response.toolCalls,
    });

    for (const call of response.toolCalls) {
      const executed = await executeInterviewTool(call, type, session);
      toolEvents.push(executed.event);
      messages.push({
        role: "tool",
        toolCallId: call.id,
        name: call.function.name,
        content: JSON.stringify(executed.result),
      });
    }
  }

  const latest = await getProfile(type);
  return {
    text:
      lastText.trim() ||
      "I've saved what you shared. What's the next specific example that comes to mind?",
    toolEvents,
    completeness: latest ? scoreCompleteness(type, latest.json) : report,
  };
}

export async function finishInterview(input: {
  session: ChatSession;
  history: ChatMessage[];
}): Promise<TurnResult> {
  const { session, history } = input;
  const type = session.profileType;
  if (!type) throw new Error("Interview session has no profile type.");

  const existing = await getProfile(type);
  const json = existing?.json ?? emptyProfile(type);
  const report = scoreCompleteness(type, json);
  const guides = getGuides(type);

  const system = `You are finalising a context-profile interview for the ${PROFILE_LABELS[type]}.

The user has decided they have given enough information. Do not ask any question.

Your job:
1. Re-read the conversation and save every fact that is not yet in the profile, using save_profile_section. Use the exact top-level fields listed by the section guide.
2. Do not invent or infer beyond what the user said.
3. Record anything important that is still unknown with flag_open_question.
4. Then return a short summary (max 150 words): what is now captured, what remains unknown, and the one thing that would most improve the profile next time.
5. Do not claim the profile is active; the user activates it.

Current coverage: ${report.percent}%. Captured: ${report.covered.join(", ") || "none"}. Missing: ${report.missing.join(", ") || "none"}.

Section field names:
${guides
  .map((guide) => `- ${guide.key}: ${(expectedFields(type, guide.key) ?? []).join(", ") || "(array)"}`)
  .join("\n")}`;

  const messages: ChatMessage[] = [
    { role: "system", content: system },
    ...history,
    {
      role: "user",
      content:
        "I have given enough information. Build the profile from what we discussed and summarise it.",
    },
  ];

  const tools = [SAVE_TOOL(guides.map((guide) => guide.key)), OPEN_QUESTION_TOOL];
  const toolEvents: ToolEvent[] = [];
  let lastText = "";

  for (let iteration = 0; iteration < 5; iteration += 1) {
    const response = await completeWithTools(messages, tools, {
      tier: "strong",
      temperature: 0.3,
      maxTokens: 2_000,
      thinking: "disabled",
    });

    await recordLlmCall("interview_finish", response, {
      sessionId: session.id,
      profileType: type,
      iteration,
    });

    if (response.content) lastText = response.content;

    if (response.toolCalls.length === 0) break;

    messages.push({
      role: "assistant",
      content: response.content ?? "",
      toolCalls: response.toolCalls,
    });

    for (const call of response.toolCalls) {
      const executed = await executeInterviewTool(call, type, session);
      toolEvents.push(executed.event);
      messages.push({
        role: "tool",
        toolCallId: call.id,
        name: call.function.name,
        content: JSON.stringify(executed.result),
      });
    }
  }

  const latest = await getProfile(type);
  return {
    text:
      lastText.trim() ||
      "I've saved what we discussed. The profile is ready for you to review and activate.",
    toolEvents,
    completeness: latest ? scoreCompleteness(type, latest.json) : report,
  };
}
