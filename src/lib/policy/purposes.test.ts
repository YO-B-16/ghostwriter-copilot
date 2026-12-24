import { describe, expect, it } from "vitest";
import { PURPOSE_POLICIES, getPurposePolicy, purposeSchema } from "./purposes";

describe("purpose policies", () => {
  it("defines a policy for every purpose", () => {
    for (const purpose of purposeSchema) {
      expect(PURPOSE_POLICIES[purpose]).toBeDefined();
    }
  });

  it("never allows zero CTAs or empty structure", () => {
    for (const purpose of purposeSchema) {
      const policy = getPurposePolicy(purpose);
      expect(policy.allowedCtas.length).toBeGreaterThan(0);
      expect(policy.structure.length).toBeGreaterThan(2);
      expect(policy.forbiddenMoves.length).toBeGreaterThan(0);
    }
  });

  it("forbids any offer mention in attract posts", () => {
    const attract = getPurposePolicy("attract");
    expect(attract.offerMention).toBe("none");
    expect(attract.maxOfferMentions).toBe(0);
    expect(attract.forbiddenCtas).toContain("book a call");
  });

  it("requires an explicit offer and a single CTA for convert posts", () => {
    const convert = getPurposePolicy("convert");
    expect(convert.offerMention).toBe("explicit");
    expect(convert.maxOfferMentions).toBeGreaterThan(0);
    expect(convert.structure.at(-1)).toContain("CTA");
    expect(convert.proofRequired.join(" ")).toContain("disqualification");
  });

  it("keeps nurture between attract and convert", () => {
    const attract = getPurposePolicy("attract");
    const nurture = getPurposePolicy("nurture");
    const convert = getPurposePolicy("convert");

    expect(attract.maxOfferMentions).toBeLessThan(nurture.maxOfferMentions);
    expect(nurture.maxOfferMentions).toBeLessThanOrEqual(
      convert.maxOfferMentions,
    );
    expect(nurture.offerMention).toBe("implicit");
  });
});
