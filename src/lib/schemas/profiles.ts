import { z } from "zod";

export const profileTypeSchema = z.enum([
  "business_context",
  "brand_voice",
  "marketing_strategy",
  "icp_profile",
  "personal_profile",
]);

export type ProfileType = z.infer<typeof profileTypeSchema>;

export const PROFILE_LABELS: Record<ProfileType, string> = {
  business_context: "Business Context",
  brand_voice: "Brand Voice",
  marketing_strategy: "Marketing Strategy",
  icp_profile: "Ideal Client Profile",
  personal_profile: "Personal Profile",
};

const confidenceSchema = z.enum(["low", "medium", "high"]);

const metadataSchema = z.looseObject({
  profile_version: z.string().optional(),
  last_updated: z.string().optional(),
  owner: z.string().optional(),
  overall_confidence: confidenceSchema.optional(),
  open_questions: z.array(z.string()).optional(),
});

const evidenceSchema = z.looseObject({
  observed: z.array(z.string()).optional(),
  inferred: z.array(z.string()).optional(),
  assumed: z.array(z.string()).optional(),
  self_reported: z.array(z.string()).optional(),
  contradictions: z.array(z.string()).optional(),
});

const validationSchema = z.looseObject({
  confidence_by_section: z.record(z.string(), z.string()).optional(),
  fields_below_medium_confidence: z.array(z.string()).optional(),
  next_validation_steps: z.array(z.string()).optional(),
});

const commonFields = {
  schema_version: z.string(),
  metadata: metadataSchema,
  evidence: evidenceSchema.optional(),
  validation: validationSchema.optional(),
};

export const personalProfileSchema = z.looseObject({
  ...commonFields,
  profile_type: z.literal("personal_profile"),
  identity: z.looseObject({}).optional(),
  worldview: z.looseObject({}).optional(),
  values: z.looseObject({}).optional(),
  decision_architecture: z.looseObject({}).optional(),
  motivation: z.looseObject({}).optional(),
  strengths_and_taste: z.looseObject({}).optional(),
  credibility: z.looseObject({}).optional(),
  communication_identity: z.looseObject({}).optional(),
  creative_process: z.looseObject({}).optional(),
  boundaries: z.looseObject({}).optional(),
  contradictions: z.array(z.unknown()).optional(),
  anti_profile: z.looseObject({}).optional(),
  direction: z.looseObject({}).optional(),
  voice_style_card: z.looseObject({}).optional(),
  calibration: z.looseObject({}).optional(),
});

export const icpProfileSchema = z.looseObject({
  ...commonFields,
  profile_type: z.literal("icp_profile"),
  definition: z.looseObject({}).optional(),
  trigger_and_situation: z.looseObject({}).optional(),
  jobs_to_be_done: z.looseObject({}).optional(),
  awareness_and_sophistication: z.looseObject({}).optional(),
  psychographics: z.looseObject({}).optional(),
  objections_and_trust: z.looseObject({}).optional(),
  buying_process: z.looseObject({}).optional(),
  information_diet: z.looseObject({}).optional(),
  language: z.looseObject({}).optional(),
  transformation: z.looseObject({}).optional(),
  anti_icp: z.looseObject({}).optional(),
  content_implications: z.looseObject({}).optional(),
});

export const businessContextSchema = z.looseObject({
  ...commonFields,
  profile_type: z.literal("business_context"),
  identity: z.looseObject({}).optional(),
  offers: z.looseObject({}).optional(),
  positioning: z.looseObject({}).optional(),
  proof: z.looseObject({}).optional(),
  customers: z.looseObject({}).optional(),
  operations: z.looseObject({}).optional(),
  economics: z.looseObject({}).optional(),
  competition: z.looseObject({}).optional(),
  strategy: z.looseObject({}).optional(),
  risks: z.looseObject({}).optional(),
  content_implications: z.looseObject({}).optional(),
  // Legacy shallow fields kept for forward compatibility.
  business_name: z.string().optional(),
  industry: z.string().optional(),
  business_model: z.string().optional(),
  core_offers: z.array(z.unknown()).optional(),
  unique_selling_proposition: z.string().optional(),
  competitors: z.array(z.unknown()).optional(),
  goals: z.looseObject({}).optional(),
});

export const brandVoiceSchema = z.looseObject({
  ...commonFields,
  profile_type: z.literal("brand_voice"),
  relationship: z.looseObject({}).optional(),
  stance: z.looseObject({}).optional(),
  registers: z.looseObject({}).optional(),
  language: z.looseObject({}).optional(),
  rhetoric: z.looseObject({}).optional(),
  formatting: z.looseObject({}).optional(),
  boundaries: z.looseObject({}).optional(),
  references: z.looseObject({}).optional(),
  consistency: z.looseObject({}).optional(),
  qa_rubric: z.looseObject({}).optional(),
  content_implications: z.looseObject({}).optional(),
  // Legacy shallow fields kept for forward compatibility.
  tone: z.array(z.string()).optional(),
  style_descriptors: z.array(z.string()).optional(),
  language_rules: z.looseObject({}).optional(),
  formatting_guidelines: z.looseObject({}).optional(),
  common_phrases: z.array(z.string()).optional(),
  phrases_to_avoid: z.array(z.string()).optional(),
});

export const marketingStrategySchema = z.looseObject({
  ...commonFields,
  profile_type: z.literal("marketing_strategy"),
  market_thesis: z.looseObject({}).optional(),
  messaging: z.looseObject({}).optional(),
  segments: z.looseObject({}).optional(),
  offer_fit: z.looseObject({}).optional(),
  pillars: z.array(z.unknown()).optional(),
  channels: z.looseObject({}).optional(),
  conversion: z.looseObject({}).optional(),
  proof_strategy: z.looseObject({}).optional(),
  calendar: z.looseObject({}).optional(),
  measurement: z.looseObject({}).optional(),
  guardrails: z.looseObject({}).optional(),
  content_implications: z.looseObject({}).optional(),
  // Legacy shallow fields kept for forward compatibility.
  positioning_statement: z.string().optional(),
  core_offers: z.array(z.unknown()).optional(),
  customer_journeys: z.array(z.unknown()).optional(),
  funnels: z.array(z.unknown()).optional(),
  audience_segments: z.array(z.unknown()).optional(),
  traffic_channels: z.looseObject({}).optional(),
  kpi_targets: z.array(z.unknown()).optional(),
});

export const PROFILE_SCHEMAS = {
  business_context: businessContextSchema,
  brand_voice: brandVoiceSchema,
  marketing_strategy: marketingStrategySchema,
  icp_profile: icpProfileSchema,
  personal_profile: personalProfileSchema,
} satisfies Record<ProfileType, z.ZodType>;

/** Sections used to compute interview coverage and profile completeness. */
export const PROFILE_SECTIONS: Record<ProfileType, string[]> = {
  business_context: [
    "identity",
    "offers",
    "positioning",
    "proof",
    "customers",
    "operations",
    "economics",
    "competition",
    "strategy",
    "risks",
    "content_implications",
  ],
  brand_voice: [
    "relationship",
    "stance",
    "registers",
    "language",
    "rhetoric",
    "formatting",
    "boundaries",
    "references",
    "consistency",
    "qa_rubric",
    "content_implications",
  ],
  marketing_strategy: [
    "market_thesis",
    "messaging",
    "segments",
    "offer_fit",
    "pillars",
    "channels",
    "conversion",
    "proof_strategy",
    "calendar",
    "measurement",
    "guardrails",
    "content_implications",
  ],
  icp_profile: [
    "definition",
    "trigger_and_situation",
    "jobs_to_be_done",
    "awareness_and_sophistication",
    "psychographics",
    "objections_and_trust",
    "buying_process",
    "information_diet",
    "language",
    "transformation",
    "anti_icp",
    "content_implications",
  ],
  personal_profile: [
    "identity",
    "worldview",
    "values",
    "decision_architecture",
    "motivation",
    "strengths_and_taste",
    "credibility",
    "communication_identity",
    "creative_process",
    "boundaries",
    "contradictions",
    "anti_profile",
    "direction",
    "voice_style_card",
    "calibration",
  ],
};

export type ParseProfileResult =
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; errors: string[] };

export function parseProfile(
  type: ProfileType,
  value: unknown,
): ParseProfileResult {
  const result = PROFILE_SCHEMAS[type].safeParse(value);
  if (!result.success) {
    return {
      ok: false,
      errors: result.error.issues.map(
        (issue) => `${issue.path.join(".") || "profile"}: ${issue.message}`,
      ),
    };
  }
  return { ok: true, data: result.data as Record<string, unknown> };
}

export function emptyProfile(
  type: ProfileType,
): Record<string, unknown> {
  return {
    profile_type: type,
    schema_version: "1.0.0",
    metadata: {
      profile_version: "0.0.0",
      overall_confidence: "low",
      open_questions: [],
    },
  };
}
