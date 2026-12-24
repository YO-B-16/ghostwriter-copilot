import { describe, expect, it } from "vitest";
import {
  PROFILE_SCHEMAS,
  PROFILE_SECTIONS,
  emptyProfile,
  parseProfile,
  profileTypeSchema,
} from "./profiles";
import {
  canActivate,
  isPopulated,
  scoreCompleteness,
} from "@/lib/profiles/completeness";

describe("profile schemas", () => {
  it("provides a schema and a section list for every profile type", () => {
    for (const type of profileTypeSchema.options) {
      expect(PROFILE_SCHEMAS[type]).toBeDefined();
      expect(PROFILE_SECTIONS[type].length).toBeGreaterThan(0);
    }
  });

  it("accepts a freshly created empty profile", () => {
    for (const type of profileTypeSchema.options) {
      const result = parseProfile(type, emptyProfile(type));
      expect(result.ok).toBe(true);
    }
  });

  it("rejects a profile whose type does not match its schema", () => {
    const result = parseProfile("icp_profile", emptyProfile("personal_profile"));
    expect(result.ok).toBe(false);
  });

  it("preserves fields that the schema does not know about yet", () => {
    const result = parseProfile("icp_profile", {
      ...emptyProfile("icp_profile"),
      future_section: { note: "kept for forward compatibility" },
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.future_section).toEqual({
        note: "kept for forward compatibility",
      });
    }
  });

  it("requires a schema version", () => {
    const result = parseProfile("icp_profile", {
      profile_type: "icp_profile",
      metadata: {},
    });
    expect(result.ok).toBe(false);
  });
});

describe("completeness", () => {
  it("treats empty containers as missing", () => {
    expect(isPopulated("")).toBe(false);
    expect(isPopulated([])).toBe(false);
    expect(isPopulated({ a: "", b: [] })).toBe(false);
    expect(isPopulated({ a: "x" })).toBe(true);
  });

  it("scores an empty profile at zero", () => {
    const report = scoreCompleteness(
      "icp_profile",
      emptyProfile("icp_profile"),
    );
    expect(report.percent).toBe(0);
    expect(report.missing.length).toBe(PROFILE_SECTIONS.icp_profile.length);
  });

  it("scores a fully populated ICP at 100 and allows activation", () => {
    const filled = { ...emptyProfile("icp_profile") };
    for (const section of PROFILE_SECTIONS.icp_profile) {
      filled[section] = { summary: `content for ${section}` };
    }

    const report = scoreCompleteness("icp_profile", filled);
    expect(report.percent).toBe(100);
    expect(canActivate(report)).toBe(true);
  });

  it("blocks activation below the threshold", () => {
    const partial = { ...emptyProfile("icp_profile") };
    partial.definition = { situation: "consultants with 2-10 staff" };

    const report = scoreCompleteness("icp_profile", partial);
    expect(report.percent).toBeLessThan(80);
    expect(canActivate(report)).toBe(false);
  });
});
