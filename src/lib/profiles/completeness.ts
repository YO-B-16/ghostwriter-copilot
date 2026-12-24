import {
  PROFILE_SECTIONS,
  type ProfileType,
} from "@/lib/schemas/profiles";

/**
 * A section counts as populated when it contains at least one meaningful
 * value. Empty strings, empty arrays and objects made only of empties do not
 * count. This is what stops the interview bot from claiming coverage it does
 * not have.
 */
export function isPopulated(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "number" || typeof value === "boolean") return true;
  if (Array.isArray(value)) return value.some(isPopulated);
  if (typeof value === "object") {
    return Object.values(value as Record<string, unknown>).some(isPopulated);
  }
  return false;
}

export type CompletenessReport = {
  percent: number;
  covered: string[];
  missing: string[];
};

export function scoreCompleteness(
  type: ProfileType,
  json: Record<string, unknown>,
): CompletenessReport {
  const sections = PROFILE_SECTIONS[type];
  const covered = sections.filter((section) => isPopulated(json[section]));
  const missing = sections.filter((section) => !isPopulated(json[section]));

  return {
    percent:
      sections.length === 0
        ? 0
        : Math.round((covered.length / sections.length) * 100),
    covered,
    missing,
  };
}

/** Sections whose absence must block a profile from being marked `active`. */
export const ACTIVATION_THRESHOLD = 80;

export function canActivate(report: CompletenessReport): boolean {
  return report.percent >= ACTIVATION_THRESHOLD;
}
