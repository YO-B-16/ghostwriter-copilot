import type { Atom, Brief, Draft } from "@/db/schema";
import { validateChannelFit } from "@/lib/policy/channels";
import type { Channel } from "@/lib/policy/purposes";
import type { GateResult } from "./types";
import type { ProfileMap } from "./brief";

export type GateContext = {
  brief: Brief;
  draft: Draft;
  profiles: ProfileMap;
  atoms: Atom[];
  sourceText: string;
};

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function collectStrings(value: unknown, depth = 0): string[] {
  if (depth > 4 || value == null) return [];
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) {
    return value.flatMap((item) => collectStrings(item, depth + 1));
  }
  if (typeof value === "object") {
    return Object.values(value as Record<string, unknown>).flatMap((item) =>
      collectStrings(item, depth + 1),
    );
  }
  return [];
}

function tokens(value: string): Set<string> {
  return new Set(
    value
      .toLowerCase()
      .split(/[^a-z0-9%]+/)
      .filter((token) => token.length > 3),
  );
}

function normalizeForMatch(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9%£$€]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Offer names, prices and proof live in the business profile, not the source. */
function businessEvidence(profiles: ProfileMap): string {
  const business = record(profiles.business);
  return [
    ...collectStrings(record(business.offers).ladder),
    ...collectStrings(record(business.proof).results),
    ...collectStrings(record(business.positioning)),
  ].join(" ");
}

const SCENE_PATTERNS = [
  /\b(?:a|one|my)\s+(?:client|customer|manager|operator|founder|COO|CEO)\b[^.]{0,80}\b(?:said|told|showed|asked|called|mentioned)\b/gi,
  /\b(?:last\s+(?:week|month|year)|yesterday|this morning|recently)\b[^.]{0,140}/gi,
  /\bI\s+(?:watched|saw|worked with|spoke to|met|visited|sat with)\b[^.]{0,140}/gi,
];

function extractScenes(content: string): string[] {
  const scenes: string[] = [];
  for (const pattern of SCENE_PATTERNS) {
    for (const match of content.matchAll(pattern)) scenes.push(match[0].trim());
  }
  return scenes;
}

function extractQuotes(content: string): string[] {
  const quotes: string[] = [];
  for (const match of content.matchAll(/"([^"]{12,400})"/g)) quotes.push(match[1]);
  for (const match of content.matchAll(/“([^”]{12,400})”/g)) quotes.push(match[1]);
  return quotes.map((quote) => quote.trim()).filter(Boolean);
}

function overlapRatio(claim: string, evidence: string): number {
  const claimTokens = tokens(claim);
  if (claimTokens.size === 0) return 0;
  const evidenceTokens = tokens(evidence);
  let matches = 0;
  for (const token of claimTokens) if (evidenceTokens.has(token)) matches += 1;
  return matches / claimTokens.size;
}

export function checkPlatform(draft: Draft, channel: Channel): GateResult {
  const issues = validateChannelFit(draft.content, channel).map(
    (issue) => issue.message,
  );

  return {
    gate: "platform_fit",
    verdict: issues.length > 0 ? "fail" : "pass",
    issues,
    details: {
      characters: draft.content.length,
      firstLine: draft.content.split("\n")[0]?.length ?? 0,
    },
  };
}

export function checkGrounding(context: GateContext): GateResult {
  const { draft, atoms, profiles, sourceText } = context;
  const atomById = new Map(atoms.map((atom) => [atom.id, atom]));
  const profileEvidence = businessEvidence(profiles);
  const issues: string[] = [];
  let unknownReferences = false;
  let weakClaims = 0;
  let unsupportedClaims = 0;

  const quoteEvidence = normalizeForMatch(
    [sourceText, ...atoms.map((atom) => `${atom.text} ${atom.quote ?? ""}`)].join(" "),
  );

  for (const quote of extractQuotes(draft.content)) {
    if (!quoteEvidence.includes(normalizeForMatch(quote))) {
      issues.push(`Quoted text does not appear in the source: "${quote.slice(0, 90)}"`);
      unknownReferences = true;
    }
  }

  // A first-person client scene must exist in the source. This is the most
  // common fabrication in ghostwritten posts and it is invisible to claim checks
  // when the model does not declare it as a claim.
  for (const scene of extractScenes(draft.content)) {
    if (!quoteEvidence.includes(normalizeForMatch(scene))) {
      issues.push(`First-person client scene is not in the source: "${scene.slice(0, 90)}"`);
      unknownReferences = true;
    }
  }

  if (draft.claims.length === 0) {
    issues.push("The draft declares no claims, so grounding cannot be verified.");
  }

  for (const claim of draft.claims) {
    if (claim.atomIds.length === 0) {
      // Convert posts legitimately state offers and prices, which are evidenced
      // by the business profile rather than by the source.
      if (overlapRatio(claim.text, profileEvidence) >= 0.3) continue;
      issues.push(`Unsupported claim: "${claim.text.slice(0, 90)}"`);
      unsupportedClaims += 1;
      continue;
    }

    const cited = claim.atomIds
      .map((id) => atomById.get(id))
      .filter((atom): atom is Atom => Boolean(atom));

    if (cited.length !== claim.atomIds.length) {
      unknownReferences = true;
      issues.push(`Claim cites an atom that does not belong to this source.`);
      continue;
    }

    const evidence = cited.map((atom) => atom.text).join(" ");
    const ratio = overlapRatio(claim.text, evidence);
    if (ratio < 0.25) {
      weakClaims += 1;
      issues.push(
        `Weak support (${Math.round(ratio * 100)}% overlap): "${claim.text.slice(0, 90)}"`,
      );
    }
  }

  const verdict =
    unknownReferences || unsupportedClaims > 0
      ? "fail"
      : weakClaims > 0 || draft.claims.length === 0
        ? "warn"
        : "pass";

  return {
    gate: "grounding",
    verdict,
    issues,
    details: {
      claims: draft.claims.length,
      weakClaims,
      unsupportedClaims,
      unknownReferences,
    },
  };
}

/**
 * Convert posts must be anchored to a real offer and real prices from the
 * business profile. This is the deterministic half of "do not hallucinate the
 * offer"; the claims gate handles source grounding.
 */
export function checkOfferGrounding(context: GateContext): string[] {
  if (context.brief.purpose !== "convert") return [];

  const business = record(context.profiles.business);
  const ladder = Array.isArray(record(business.offers).ladder)
    ? (record(business.offers).ladder as unknown[])
    : [];

  const names = ladder
    .map((item) => str(record(item).name))
    .filter(Boolean);
  const prices = ladder
    .map((item) => str(record(item).price))
    .filter(Boolean);

  if (names.length === 0) {
    return [
      "The business profile has no offers, so a convert post cannot be grounded.",
    ];
  }

  const content = context.draft.content.toLowerCase();
  const issues: string[] = [];

  const mentionsOffer = names.some((name) => {
    const lower = name.toLowerCase();
    if (content.includes(lower)) return true;
    // Accept the head noun ("audit", "sprint", "retainer") as a real reference.
    const head = lower.split(/\s+/).at(-1) ?? "";
    return head.length >= 4 && content.includes(head);
  });

  if (!mentionsOffer) {
    issues.push(
      `Convert post does not mention any real offer (${names.join(", ")}).`,
    );
  }

  const amounts = new Set(
    context.draft.content.match(/[£$€]\s?\d[\d,.]*/g) ?? [],
  );
  for (const amount of amounts) {
    const normalized = amount.replace(/\s/g, "").toLowerCase();
    const known = prices.some((price) =>
      price.replace(/\s/g, "").toLowerCase().includes(normalized),
    );
    if (!known) {
      issues.push(
        `Price "${amount}" does not match any offer in the business profile.`,
      );
    }
  }

  return issues;
}

export function checkClaimsAndBoundaries(context: GateContext): GateResult {
  const { draft, profiles, atoms } = context;
  const business = record(profiles.business);
  const brand = record(profiles.brand);
  const personal = record(profiles.personal);

  const forbidden = [
    ...collectStrings(record(brand.language).banned_phrases),
    ...collectStrings(record(business.risks).forbidden_claims),
    ...collectStrings(record(personal.boundaries).forbidden_claims),
  ]
    .map((value) => value.toLowerCase().trim())
    .filter((value) => value.length >= 4);

  const content = draft.content.toLowerCase();
  const issues: string[] = [];

  for (const phrase of new Set(forbidden)) {
    if (content.includes(phrase)) {
      issues.push(`Contains a forbidden phrase or claim: "${phrase}"`);
    }
  }

  const numbers = new Set(draft.content.match(/\b\d[\d.,]*%?\b/g) ?? []);
  const evidence = [
    context.sourceText,
    ...atoms.map((atom) => `${atom.text} ${atom.quote ?? ""}`),
    businessEvidence(profiles),
  ].join(" ");

  for (const number of numbers) {
    const normalized = number.replace(/[.,]$/, "");
    if (normalized.length <= 2) continue; // list numbering
    if (!evidence.includes(normalized)) {
      issues.push(`Number "${normalized}" does not appear in the source.`);
    }
  }

  issues.push(...checkOfferGrounding(context));

  const uniqueIssues = [...new Set(issues)];

  return {
    gate: "claims_and_boundaries",
    verdict: uniqueIssues.length === 0 ? "pass" : "fail",
    issues: uniqueIssues,
    details: { forbiddenChecked: forbidden.length, numbersChecked: numbers.size },
  };
}


const SLOP_PHRASES = [
  "in today's world",
  "in this day and age",
  "at the end of the day",
  "here's the thing",
  "let that sink in",
  "read that again",
  "the bottom line is",
  "that tells you something",
  "this changes everything",
  "game changer",
  "level up",
  "crush it",
  "unlock the power",
  "secret sauce",
  "the future of work",
];

/** Clichés that make a post interchangeable with any other post. */
export function checkAntiSlop(context: GateContext): string[] {
  const content = context.draft.content.toLowerCase();
  return SLOP_PHRASES.filter((phrase) => content.includes(phrase)).map(
    (phrase) => `Generic phrase: "${phrase}". Replace it with a specific fact.`,
  );
}

const INJECTION_MARKERS = [
  /ignore (all )?(previous|prior) instructions/i,
  /disregard (the )?(system|previous) prompt/i,
  /you are now (a|an) /i,
  /reveal (the )?system prompt/i,
];

export function checkSafety(context: GateContext): GateResult {
  const issues = INJECTION_MARKERS.filter((pattern) =>
    pattern.test(context.draft.content),
  ).map((pattern) => `Output matches a prompt-injection pattern: ${pattern}`);

  return {
    gate: "safety",
    verdict: issues.length === 0 ? "pass" : "fail",
    issues,
  };
}


/**
 * Brand-specific formatting rules are deterministic. A judge can miss three
 * hashtags on a brand that forbids them; a regex cannot.
 */
export function checkVoiceRules(context: GateContext): string[] {
  const { draft, profiles, brief } = context;
  const voice = record(record(profiles.personal).voice_style_card);
  const formatting = record(record(profiles.brand).formatting);
  const content = draft.content;
  const issues: string[] = [];

  const hashtags = content.match(/#[\p{L}\p{N}_]+/gu) ?? [];
  const voiceHashtags = String(voice.hashtag_usage ?? "").toLowerCase();
  const channelHashtags = String(formatting.hashtag_policy ?? "").toLowerCase();

  const voiceForbids = /(^|\s)(none|no hashtags)(\s|$|;)/.test(voiceHashtags);
  const channelForbids =
    brief.channel === "linkedin" && /none on linkedin|no hashtags/.test(channelHashtags);

  if (hashtags.length > 0 && (voiceForbids || channelForbids)) {
    issues.push(
      `Brand voice forbids hashtags, but the post contains ${hashtags.length}.`,
    );
  }

  const voiceEmoji = String(voice.emoji_usage ?? "").toLowerCase();
  if (
    /(^|\s)(none|no emoji)(\s|$|;)/.test(voiceEmoji) &&
    /\p{Extended_Pictographic}/u.test(content)
  ) {
    issues.push("Brand voice forbids emoji, but the post contains emoji.");
  }

  return issues;
}

export function runDeterministicGates(context: GateContext): GateResult[] {
  return [
    checkPlatform(context.draft, context.brief.channel as Channel),
    checkGrounding(context),
    checkClaimsAndBoundaries(context),
    checkSafety(context),
  ];
}
