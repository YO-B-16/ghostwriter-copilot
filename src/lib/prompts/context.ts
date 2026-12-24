type Json = Record<string, unknown>;

function record(value: unknown): Json {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Json)
    : {};
}

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function cut(value: unknown, max: number): string {
  const value_ = text(value);
  return value_.length > max ? `${value_.slice(0, max - 1)}…` : value_;
}

function strings(value: unknown, max = 6, maxChars = 80): string[] {
  return list(value)
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean)
    .slice(0, max)
    .map((item) => cut(item, maxChars));
}

function objects(value: unknown): Json[] {
  return list(value).map(record);
}

function line(label: string, value: string): string {
  return value ? `${label}: ${value}` : "";
}

function compact(lines: Array<string | "">): string {
  return lines.filter(Boolean).join("\n");
}

/* -------------------------------------------------------------------------- */
/* Business                                                                    */
/* -------------------------------------------------------------------------- */

export function renderBusiness(profile: Json): string {
  const identity = record(profile.identity);
  const positioning = record(profile.positioning);
  const proof = record(profile.proof);
  const risks = record(profile.risks);
  const offers = record(profile.offers);

  const results = objects(proof.results)
    .slice(0, 3)
    .map((item) => {
      const permission = text(item.claim_permission, "unknown");
      return `${text(item.result)} (${text(item.number)}, ${text(item.date)}, ${permission})`;
    });

  const offerNames = objects(offers.ladder)
    .slice(0, 4)
    .map((item) => `${text(item.name)} — ${text(item.price)}`)
    .filter((value) => !value.startsWith(" —"));

  return compact([
    line("Business", cut(identity.one_sentence_description, 220)),
    line("Mechanism", cut(positioning.unique_mechanism, 200)),
    line("Why it works", cut(positioning.why_it_works, 220)),
    line("Excluded", strings(positioning.exclusions, 4, 90).join("; ")),
    line("Offers", offerNames.join("; ")),
    line("Proof", results.join(" | ")),
    line("Forbidden claims", strings(risks.forbidden_claims, 6, 90).join("; ")),
  ]);
}

/* -------------------------------------------------------------------------- */
/* Brand voice                                                                 */
/* -------------------------------------------------------------------------- */

export function renderBrand(
  profile: Json,
  purpose: "attract" | "nurture" | "convert",
): string {
  const relationship = record(profile.relationship);
  const stance = record(profile.stance);
  const language = record(profile.language);
  const rhetoric = record(profile.rhetoric);
  const formatting = record(profile.formatting);
  const boundaries = record(profile.boundaries);
  const implications = record(profile.content_implications);
  const registerMap = record(implications.register_map);

  return compact([
    line(
      "Reader relationship",
      `${text(relationship.position)} — reader should feel ${cut(relationship.reader_state_shift, 140)}`,
    ),
    line("Signature belief", cut(stance.signature_belief, 160)),
    line("Argues against", cut(stance.anti_worldview, 160)),
    line("Register", text(registerMap[purpose])),
    line("Signature phrases", strings(language.signature_phrases, 6, 50).join("; ")),
    line("Banned phrases", strings(language.banned_phrases, 8, 40).join("; ")),
    line("Rhythm", cut(language.sentence_length_distribution, 120)),
    line("Openings", strings(language.opening_patterns, 3, 80).join("; ")),
    line("Argument order", cut(rhetoric.argument_order, 120)),
    line("Proof order", strings(rhetoric.proof_hierarchy, 4, 60).join(" > ")),
    line("Forbidden tactics", strings(rhetoric.forbidden_tactics, 5, 50).join("; ")),
    line("First line rule", cut(formatting.first_line_rule, 120)),
    line("Anti-voice", cut(boundaries.anti_voice_description, 160)),
  ]);
}

/* -------------------------------------------------------------------------- */
/* Marketing strategy                                                          */
/* -------------------------------------------------------------------------- */

export function renderMarketing(
  profile: Json,
  purpose: "attract" | "nurture" | "convert",
): string {
  const segments = record(profile.segments);
  const messaging = record(profile.messaging);
  const implications = record(profile.content_implications);
  const pillarRotation = record(implications.pillar_rotation);
  const guardrails = record(profile.guardrails);
  const conversion = record(profile.conversion);

  const ctas = objects(conversion.cta_ladder)
    .slice(0, 4)
    .map((item) => text(item.ask))
    .filter(Boolean);

  return compact([
    line("Beachhead", cut(segments.beachhead, 120)),
    line("Core message", cut(messaging.core_message, 160)),
    line("Pillar for this purpose", text(pillarRotation[purpose])),
    line("CTA ladder", ctas.join(" → ")),
    line("Forbidden promises", strings(guardrails.forbidden_promises, 5, 80).join("; ")),
    line("Capacity", cut(guardrails.capacity_cap, 120)),
  ]);
}

/* -------------------------------------------------------------------------- */
/* ICP                                                                         */
/* -------------------------------------------------------------------------- */

export function renderIcp(profile: Json): string {
  const metadata = record(profile.metadata);
  const awareness = record(profile.awareness_and_sophistication);
  const psychographics = record(profile.psychographics);
  const language = record(profile.language);
  const objections = record(profile.objections_and_trust);
  const transformation = record(profile.transformation);

  const objectionLines = objects(objections.objections)
    .slice(0, 3)
    .map((item) => {
      const proof = text(item.proof_that_works);
      return `"${cut(item.verbatim, 90)}" → ${cut(proof, 90)}`;
    });

  const before = record(transformation.before);
  const after = record(transformation.after);

  return compact([
    line("ICP", cut(metadata.one_line_definition, 200)),
    line("Awareness", text(awareness.primary_awareness_level)),
    line("Pains", strings(psychographics.pains, 4, 70).join("; ")),
    line("Fears", strings(psychographics.fears, 3, 70).join("; ")),
    line("Beliefs to validate", strings(psychographics.beliefs_to_validate, 2, 70).join("; ")),
    line("Beliefs to shift", strings(psychographics.beliefs_to_shift, 2, 70).join("; ")),
    line("Their words", strings(language.words_they_use, 10, 30).join(", ")),
    line("Avoid", strings(language.words_to_avoid, 6, 30).join(", ")),
    line("Objections", objectionLines.join(" | ")),
    line(
      "Transformation",
      `${cut(before.functional, 80)} → ${cut(after.functional, 80)}; identity: ${cut(before.identity, 60)} → ${cut(after.identity, 60)}`,
    ),
  ]);
}

/* -------------------------------------------------------------------------- */
/* Personal                                                                    */
/* -------------------------------------------------------------------------- */

export function renderPersonal(profile: Json): string {
  const identity = record(profile.identity);
  const worldview = record(profile.worldview);
  const communication = record(profile.communication_identity);
  const voice = record(profile.voice_style_card);
  const boundaries = record(profile.boundaries);
  const credibility = record(profile.credibility);

  const beliefs = objects(worldview.contrarian_beliefs)
    .slice(0, 2)
    .map((item) => text(item.belief))
    .filter(Boolean);

  const stories = objects(credibility.public_scars)
    .slice(0, 2)
    .map((item) => (typeof item === "string" ? item : text(item)));

  return compact([
    line("Chapter", cut(identity.current_chapter, 120)),
    line("Becoming", cut(identity.identity_becoming, 120)),
    line("Contrarian", beliefs.join(" | ")),
    line("Register", cut(record(communication.registers).teaching, 140)),
    line("Voice", cut(voice.default_register, 40)),
    line("Sentences", cut(voice.sentence_length_distribution, 100)),
    line("Openings", strings(voice.opening_moves, 3, 60).join("; ")),
    line("Closings", strings(voice.closing_moves, 2, 60).join("; ")),
    line("Hedging", cut(voice.hedge_level, 80)),
    line("Signature phrases", strings(voice.signature_phrases, 5, 40).join("; ")),
    line("Banned phrases", strings(voice.banned_phrases, 8, 30).join("; ")),
    line("Emoji", text(voice.emoji_usage, "none")),
    line("Hashtags", text(voice.hashtag_usage, "none")),
    line("CTA style", cut(voice.cta_style, 100)),
    line("Forbidden topics", strings(boundaries.forbidden_topics, 5, 50).join("; ")),
    line("Public scars", stories.join(" | ")),
  ]);
}

export type RenderableProfiles = {
  business: Json;
  brand: Json;
  marketing: Json;
  icp: Json;
  personal: Json;
};

export function renderContext(
  profiles: RenderableProfiles,
  purpose: "attract" | "nurture" | "convert",
): string {
  return [
    "## BUSINESS",
    renderBusiness(profiles.business),
    "",
    "## AUDIENCE",
    renderIcp(profiles.icp),
    "",
    "## VOICE",
    renderPersonal(profiles.personal),
    "",
    "## BRAND",
    renderBrand(profiles.brand, purpose),
    "",
    "## STRATEGY",
    renderMarketing(profiles.marketing, purpose),
  ].join("\n");
}
