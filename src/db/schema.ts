import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/**
 * Retrieval is lexical by default because the current provider (DeepSeek)
 * exposes no embeddings endpoint. When a second provider is added, an
 * `embedding` column can be introduced without changing this table's shape.
 */

export const profileTypeEnum = pgEnum("profile_type", [
  "business_context",
  "brand_voice",
  "marketing_strategy",
  "icp_profile",
  "personal_profile",
]);

export const profileStatusEnum = pgEnum("profile_status", [
  "draft",
  "in_review",
  "active",
  "archived",
]);

export const interviewStatusEnum = pgEnum("interview_status", [
  "active",
  "completed",
  "abandoned",
]);

export const turnRoleEnum = pgEnum("turn_role", ["assistant", "user", "system"]);

export const chatModeEnum = pgEnum("chat_mode", ["interview", "create"]);

export const chatStatusEnum = pgEnum("chat_status", [
  "active",
  "completed",
  "abandoned",
]);

export const chatRoleEnum = pgEnum("chat_role", [
  "system",
  "user",
  "assistant",
  "tool",
]);

export const sourceKindEnum = pgEnum("source_kind", [
  "paste",
  "url",
  "youtube",
  "newsletter",
]);

export const extractionMethodEnum = pgEnum("extraction_method", [
  "manual_paste",
  "readability",
  "yt_dlp_captions",
  "fallback_text",
]);

export const atomTypeEnum = pgEnum("atom_type", [
  "story",
  "claim",
  "contrarian_take",
  "statistic",
  "framework",
  "quote",
  "client_anecdote",
  "objection",
  "metaphor",
  "actionable_step",
]);

export const purposeEnum = pgEnum("purpose", ["attract", "nurture", "convert"]);

export const channelEnum = pgEnum("channel", ["linkedin", "x"]);

export const runStatusEnum = pgEnum("run_status", [
  "queued",
  "running",
  "succeeded",
  "failed",
  "cancelled",
]);

export const stepStatusEnum = pgEnum("step_status", [
  "pending",
  "running",
  "succeeded",
  "failed",
  "skipped",
]);

export const draftStatusEnum = pgEnum("draft_status", [
  "draft",
  "approved",
  "rejected",
]);

export const gateEnum = pgEnum("gate", [
  "grounding",
  "voice",
  "purpose_fit",
  "platform_fit",
  "claims_and_boundaries",
  "safety",
]);

export const verdictEnum = pgEnum("verdict", ["pass", "warn", "fail"]);

export const raterEnum = pgEnum("rater", ["human", "llm_judge"]);

const createdAt = timestamp("created_at", { withTimezone: true })
  .defaultNow()
  .notNull();
const updatedAt = timestamp("updated_at", { withTimezone: true })
  .defaultNow()
  .notNull();

export const identities = pgTable(
  "identities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    company: text("company"),
    slug: text("slug").notNull(),
    status: text("status").notNull().default("active"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt,
    updatedAt,
  },
  (table) => [uniqueIndex("identities_slug_unique").on(table.slug)],
);

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    identityId: uuid("identity_id")
      .notNull()
      .references(() => identities.id, { onDelete: "cascade" }),
    type: profileTypeEnum("type").notNull(),
    version: integer("version").notNull().default(1),
    status: profileStatusEnum("status").notNull().default("draft"),
    completeness: integer("completeness").notNull().default(0),
    json: jsonb("json").$type<Record<string, unknown>>().notNull(),
    createdAt,
    updatedAt,
  },
  (table) => [
    uniqueIndex("profiles_identity_type_unique").on(table.identityId, table.type),
  ],
);

export const profileVersions = pgTable(
  "profile_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    json: jsonb("json").$type<Record<string, unknown>>().notNull(),
    completeness: integer("completeness").notNull().default(0),
    reason: text("reason"),
    createdAt,
  },
  (table) => [
    uniqueIndex("profile_versions_profile_version_unique").on(
      table.profileId,
      table.version,
    ),
  ],
);

// Legacy interview tables, superseded by chat_sessions/chat_messages. Kept to
// avoid a destructive migration in the middle of the build; they are unused.
export const interviewSessions = pgTable("interview_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  profileType: profileTypeEnum("profile_type").notNull(),
  status: interviewStatusEnum("status").notNull().default("active"),
  coveredSections: jsonb("covered_sections")
    .$type<string[]>()
    .notNull()
    .default(sql`'[]'::jsonb`),
  openQuestions: jsonb("open_questions")
    .$type<string[]>()
    .notNull()
    .default(sql`'[]'::jsonb`),
  createdAt,
  updatedAt,
});

export const interviewTurns = pgTable(
  "interview_turns",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => interviewSessions.id, { onDelete: "cascade" }),
    role: turnRoleEnum("role").notNull(),
    content: text("content").notNull(),
    toolCalls: jsonb("tool_calls").$type<unknown[]>(),
    createdAt,
  },
  (table) => [index("interview_turns_session_idx").on(table.sessionId)],
);

export const chatSessions = pgTable(
  "chat_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    identityId: uuid("identity_id")
      .notNull()
      .references(() => identities.id, { onDelete: "cascade" }),
    mode: chatModeEnum("mode").notNull(),
    profileType: profileTypeEnum("profile_type"),
    title: text("title").notNull().default("Untitled session"),
    status: chatStatusEnum("status").notNull().default("active"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt,
    updatedAt,
  },
  (table) => [
    index("chat_sessions_updated_idx").on(table.updatedAt),
    index("chat_sessions_identity_idx").on(table.identityId),
  ],
);

export const chatMessages = pgTable(
  "chat_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => chatSessions.id, { onDelete: "cascade" }),
    role: chatRoleEnum("role").notNull(),
    content: text("content").notNull().default(""),
    toolCalls: jsonb("tool_calls").$type<unknown[]>(),
    toolCallId: text("tool_call_id"),
    name: text("name"),
    createdAt,
  },
  (table) => [index("chat_messages_session_idx").on(table.sessionId)],
);

export const sources = pgTable(
  "sources",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    identityId: uuid("identity_id")
      .notNull()
      .references(() => identities.id, { onDelete: "cascade" }),
    kind: sourceKindEnum("kind").notNull(),
    url: text("url"),
    title: text("title"),
    author: text("author"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    rawText: text("raw_text").notNull(),
    contentHash: text("content_hash").notNull(),
    extractionMethod: extractionMethodEnum("extraction_method").notNull(),
    extractionConfidence: real("extraction_confidence").notNull().default(1),
    wordCount: integer("word_count").notNull().default(0),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt,
  },
  (table) => [
    uniqueIndex("sources_identity_hash_unique").on(
      table.identityId,
      table.contentHash,
    ),
    index("sources_identity_idx").on(table.identityId),
  ],
);

export const atoms = pgTable(
  "atoms",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => sources.id, { onDelete: "cascade" }),
    type: atomTypeEnum("type").notNull(),
    text: text("text").notNull(),
    quote: text("quote"),
    locator: text("locator"),
    tags: jsonb("tags").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    createdAt,
  },
  (table) => [
    index("atoms_source_idx").on(table.sourceId),
    index("atoms_search_idx").using(
      "gin",
      sql`to_tsvector('english', ${table.text})`,
    ),
  ],
);

export const briefs = pgTable("briefs", {
  id: uuid("id").primaryKey().defaultRandom(),
  sourceId: uuid("source_id").references(() => sources.id, {
    onDelete: "set null",
  }),
  purpose: purposeEnum("purpose").notNull(),
  channel: channelEnum("channel").notNull(),
  icpSegment: text("icp_segment").notNull(),
  awarenessLevel: text("awareness_level").notNull(),
  angle: text("angle").notNull(),
  coreClaim: text("core_claim").notNull(),
  atomIds: jsonb("atom_ids").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  profilesUsed: jsonb("profiles_used")
    .$type<
      Array<{
        type: string;
        version: number;
        completeness: number;
        status: string;
      }>
    >()
    .notNull()
    .default(sql`'[]'::jsonb`),
  cta: text("cta"),
  constraints: jsonb("constraints").$type<Record<string, unknown>>(),
  createdAt,
});

export const drafts = pgTable(
  "drafts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    briefId: uuid("brief_id")
      .notNull()
      .references(() => briefs.id, { onDelete: "cascade" }),
    variant: integer("variant").notNull().default(1),
    content: text("content").notNull(),
    claims: jsonb("claims")
      .$type<Array<{ text: string; atomIds: string[] }>>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    model: text("model").notNull(),
    promptTokens: integer("prompt_tokens").notNull().default(0),
    completionTokens: integer("completion_tokens").notNull().default(0),
    costUsd: real("cost_usd").notNull().default(0),
    latencyMs: integer("latency_ms").notNull().default(0),
    parentDraftId: uuid("parent_draft_id"),
    revision: integer("revision").notNull().default(0),
    status: draftStatusEnum("status").notNull().default("draft"),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    createdAt,
  },
  (table) => [
    index("drafts_brief_idx").on(table.briefId),
    index("drafts_parent_idx").on(table.parentDraftId),
  ],
);

export const qaReviews = pgTable(
  "qa_reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    draftId: uuid("draft_id")
      .notNull()
      .references(() => drafts.id, { onDelete: "cascade" }),
    gate: gateEnum("gate").notNull(),
    verdict: verdictEnum("verdict").notNull(),
    score: real("score"),
    issues: jsonb("issues").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    details: jsonb("details").$type<Record<string, unknown>>(),
    createdAt,
  },
  (table) => [index("qa_reviews_draft_idx").on(table.draftId)],
);

export const runs = pgTable("runs", {
  id: uuid("id").primaryKey().defaultRandom(),
  sourceId: uuid("source_id").references(() => sources.id, {
    onDelete: "set null",
  }),
  briefId: uuid("brief_id").references(() => briefs.id, {
    onDelete: "set null",
  }),
  purpose: purposeEnum("purpose"),
  channel: channelEnum("channel"),
  variants: integer("variants").notNull().default(1),
  costUsd: real("cost_usd").notNull().default(0),
  status: runStatusEnum("status").notNull().default("queued"),
  error: text("error"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
});

export const runSteps = pgTable(
  "run_steps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    runId: uuid("run_id")
      .notNull()
      .references(() => runs.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    status: stepStatusEnum("status").notNull().default("pending"),
    input: jsonb("input").$type<unknown>(),
    output: jsonb("output").$type<unknown>(),
    error: text("error"),
    durationMs: integer("duration_ms"),
    createdAt,
  },
  (table) => [index("run_steps_run_idx").on(table.runId)],
);

export const evalCases = pgTable("eval_cases", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  sourceId: uuid("source_id").references(() => sources.id, {
    onDelete: "set null",
  }),
  purpose: purposeEnum("purpose").notNull(),
  channel: channelEnum("channel").notNull(),
  baseline: text("baseline").notNull(),
  batch: text("batch").notNull().default(""),
  content: text("content").notNull().default(""),
  model: text("model"),
  costUsd: real("cost_usd").notNull().default(0),
  notes: text("notes"),
  createdAt,
});

export const evalScores = pgTable(
  "eval_scores",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => evalCases.id, { onDelete: "cascade" }),
    rater: raterEnum("rater").notNull(),
    dimension: text("dimension").notNull(),
    score: real("score").notNull(),
    comment: text("comment"),
    createdAt,
  },
  (table) => [index("eval_scores_case_idx").on(table.caseId)],
);

export const llmCalls = pgTable(
  "llm_calls",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    operation: text("operation").notNull(),
    model: text("model").notNull(),
    promptTokens: integer("prompt_tokens").notNull().default(0),
    completionTokens: integer("completion_tokens").notNull().default(0),
    reasoningTokens: integer("reasoning_tokens").notNull().default(0),
    costUsd: real("cost_usd").notNull().default(0),
    latencyMs: integer("latency_ms").notNull().default(0),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt,
  },
  (table) => [index("llm_calls_operation_idx").on(table.operation, table.createdAt)],
);

export const appSettings = pgTable("app_settings", {
  id: integer("id").primaryKey().default(1),
  activeIdentityId: uuid("active_identity_id").references(() => identities.id, {
    onDelete: "set null",
  }),
  llmBaseUrl: text("llm_base_url"),
  llmApiKeyEncrypted: text("llm_api_key_encrypted"),
  llmModelStrong: text("llm_model_strong"),
  llmModelCheap: text("llm_model_cheap"),
  llmSupportsThinking: boolean("llm_supports_thinking").notNull().default(true),
  updatedAt,
});

export const voiceSamples = pgTable(
  "voice_samples",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    identityId: uuid("identity_id")
      .notNull()
      .references(() => identities.id, { onDelete: "cascade" }),
    channel: text("channel").notNull().default("linkedin"),
    content: text("content").notNull(),
    sourceUrl: text("source_url"),
    postedAt: timestamp("posted_at", { withTimezone: true }),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt,
  },
  (table) => [index("voice_samples_identity_idx").on(table.identityId)],
);

export const feedback = pgTable("feedback", {
  id: uuid("id").primaryKey().defaultRandom(),
  message: text("message").notNull(),
  context: jsonb("context").$type<Record<string, unknown>>(),
  githubIssueUrl: text("github_issue_url"),
  resolved: boolean("resolved").notNull().default(false),
  createdAt,
});

export type Identity = typeof identities.$inferSelect;
export type Profile = typeof profiles.$inferSelect;
export type Source = typeof sources.$inferSelect;
export type Atom = typeof atoms.$inferSelect;
export type Brief = typeof briefs.$inferSelect;
export type Draft = typeof drafts.$inferSelect;
export type LlmCall = typeof llmCalls.$inferSelect;
export type QaReview = typeof qaReviews.$inferSelect;
export type Run = typeof runs.$inferSelect;
export type RunStepRecord = typeof runSteps.$inferSelect;
export type ChatSession = typeof chatSessions.$inferSelect;
export type ChatMessageRecord = typeof chatMessages.$inferSelect;
export type AppSettings = typeof appSettings.$inferSelect;
export type VoiceSample = typeof voiceSamples.$inferSelect;
export type RunStep = typeof runSteps.$inferSelect;
