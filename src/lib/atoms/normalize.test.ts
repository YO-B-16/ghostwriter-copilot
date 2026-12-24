import { describe, expect, it } from "vitest";
import { normalizeAtom } from "./normalize";

describe("normalizeAtom", () => {
  it("keeps a well-formed atom", () => {
    const atom = normalizeAtom({
      type: "framework",
      text: "Map the handoff before you automate it.",
      quote: "Map it before you automate it.",
      tags: ["Process", "OWNERSHIP"],
    });

    expect(atom).toEqual({
      type: "framework",
      text: "Map the handoff before you automate it.",
      quote: "Map it before you automate it.",
      tags: ["process", "ownership"],
    });
  });

  it("falls back to claim for unknown types", () => {
    const atom = normalizeAtom({ type: "hot_take", text: "A sufficiently long claim." });
    expect(atom?.type).toBe("claim");
  });

  it("drops fragments that are too short", () => {
    expect(normalizeAtom({ type: "claim", text: "too short" })).toBeNull();
    expect(normalizeAtom({ text: "" })).toBeNull();
    expect(normalizeAtom({})).toBeNull();
  });

  it("accepts tags as a comma-separated string", () => {
    const atom = normalizeAtom({
      text: "A sufficiently long claim about operations.",
      tags: "ops, process, handoff",
    });
    expect(atom?.tags).toEqual(["ops", "process", "handoff"]);
  });

  it("caps text length and tag count", () => {
    const atom = normalizeAtom({
      text: "x".repeat(2_000),
      tags: ["a", "b", "c", "d", "e", "f", "g", "h"],
    });
    expect(atom?.text.length).toBe(800);
    expect(atom?.tags.length).toBe(6);
  });

  it("normalises an empty quote to null", () => {
    const atom = normalizeAtom({ text: "A sufficiently long claim.", quote: "   " });
    expect(atom?.quote).toBeNull();
  });

  it("handles non-string fields without throwing", () => {
    const atom = normalizeAtom({
      type: 42,
      text: "A sufficiently long claim.",
      quote: {},
      tags: 12,
    });
    expect(atom?.type).toBe("claim");
    expect(atom?.quote).toBeNull();
    expect(atom?.tags).toEqual([]);
  });
});
