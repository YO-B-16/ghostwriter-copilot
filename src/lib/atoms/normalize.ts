import { ATOM_TYPES, type AtomType } from "./types";

const ATOM_TYPE_SET = new Set<string>(ATOM_TYPES);

export type RawAtom = {
  type?: unknown;
  text?: unknown;
  quote?: unknown;
  tags?: unknown;
};

export type NormalizedAtom = {
  type: AtomType;
  text: string;
  quote: string | null;
  tags: string[];
};

const MAX_TEXT = 800;
const MIN_TEXT = 20;

/**
 * Models occasionally return an unknown type, a too-short fragment, or tags as
 * a string. Validation happens per atom so one bad item cannot invalidate an
 * entire chunk.
 */
export function normalizeAtom(raw: RawAtom): NormalizedAtom | null {
  const text = typeof raw.text === "string" ? raw.text.trim() : "";
  if (text.length < MIN_TEXT) return null;

  const type =
    typeof raw.type === "string" && ATOM_TYPE_SET.has(raw.type)
      ? (raw.type as AtomType)
      : "claim";

  const quote =
    typeof raw.quote === "string" && raw.quote.trim().length > 0
      ? raw.quote.trim().slice(0, MAX_TEXT)
      : null;

  const tags = Array.isArray(raw.tags)
    ? raw.tags
        .filter((tag): tag is string => typeof tag === "string")
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 6)
    : typeof raw.tags === "string"
      ? raw.tags
          .split(/[,\s]+/)
          .map((tag) => tag.trim().toLowerCase())
          .filter(Boolean)
          .slice(0, 6)
      : [];

  return {
    type,
    text: text.slice(0, MAX_TEXT),
    quote,
    tags,
  };
}
