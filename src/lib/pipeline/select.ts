import type { Atom } from "@/db/schema";
import type { Purpose } from "@/lib/policy/purposes";
import type { AtomType } from "@/lib/atoms/types";

const TYPE_WEIGHTS: Record<Purpose, Partial<Record<AtomType, number>>> = {
  attract: {
    story: 3,
    contrarian_take: 3,
    statistic: 2,
    metaphor: 2,
    quote: 2,
    client_anecdote: 2,
    claim: 1,
    framework: 1,
    objection: 0.5,
    actionable_step: 0.5,
  },
  nurture: {
    framework: 3,
    client_anecdote: 3,
    actionable_step: 2,
    statistic: 2,
    claim: 1.5,
    story: 1.5,
    objection: 1,
    contrarian_take: 1,
    quote: 1,
    metaphor: 0.5,
  },
  convert: {
    objection: 3,
    statistic: 3,
    client_anecdote: 3,
    framework: 2,
    claim: 1.5,
    actionable_step: 1,
    story: 1,
    contrarian_take: 0.5,
    quote: 0.5,
    metaphor: 0.5,
  },
};

const STOPWORDS = new Set([
  "the","and","for","with","that","this","from","they","their","have","has","are",
  "was","were","will","would","can","could","should","about","into","when","what",
  "which","your","you","our","not","but","all","any","how","why","who","its","it's",
  "been","being","more","most","less","than","then","there","here","also","just",
  "one","two","three","very","much","many","some","such","only","over","under",
]);

function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^a-z0-9%]+/)
    .filter((token) => token.length > 3 && !STOPWORDS.has(token));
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

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function audienceTerms(icp: Record<string, unknown>): Set<string> {
  const language = record(icp.language);
  const psychographics = record(icp.psychographics);
  const objections = record(icp.objections_and_trust);

  const source = [
    ...collectStrings(language.words_they_use),
    ...collectStrings(language.problem_language),
    ...collectStrings(psychographics.pains),
    ...collectStrings(psychographics.fears),
    ...collectStrings(objections.objections),
  ];

  return new Set(source.flatMap(tokenize));
}

export type SelectedAtom = {
  atom: Atom;
  score: number;
  reasons: string[];
};

/**
 * Lexical, deterministic selection. The current provider exposes no embeddings,
 * so ranking is based on atom type, audience vocabulary and tag overlap. The
 * reasons are stored so the UI and the report can explain each choice.
 */
export function selectAtoms(
  atoms: Atom[],
  purpose: Purpose,
  icp: Record<string, unknown>,
  limit = 8,
): SelectedAtom[] {
  const audience = audienceTerms(icp);
  const weights = TYPE_WEIGHTS[purpose];

  const scored = atoms.map((atom) => {
    const reasons: string[] = [];
    let score = weights[atom.type] ?? 0.5;
    reasons.push(`type:${atom.type}`);

    const atomTokens = new Set([
      ...tokenize(atom.text),
      ...(atom.tags ?? []).flatMap(tokenize),
    ]);

    let overlap = 0;
    for (const token of atomTokens) {
      if (audience.has(token)) overlap += 1;
    }
    if (overlap > 0) {
      score += Math.min(overlap, 6) * 0.75;
      reasons.push(`audience:${overlap}`);
    }

    if (atom.quote) {
      score += 0.5;
      reasons.push("verbatim");
    }

    if (atom.text.length > 700) {
      score -= 0.75;
      reasons.push("long");
    }

    return { atom, score, reasons };
  });

  scored.sort((a, b) => b.score - a.score || a.atom.id.localeCompare(b.atom.id));

  const selected: SelectedAtom[] = [];
  const perType = new Map<string, number>();

  for (const item of scored) {
    if (selected.length >= limit) break;
    const used = perType.get(item.atom.type) ?? 0;
    if (used >= 3) continue;
    perType.set(item.atom.type, used + 1);
    selected.push(item);
  }

  return selected;
}
