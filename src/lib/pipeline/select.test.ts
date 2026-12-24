import { describe, expect, it } from "vitest";
import type { Atom } from "@/db/schema";
import { selectAtoms } from "./select";

function atom(partial: Partial<Atom> & Pick<Atom, "id" | "type" | "text">): Atom {
  return {
    sourceId: "source",
    quote: null,
    locator: null,
    tags: [],
    createdAt: new Date(),
    ...partial,
  } as Atom;
}

const icp = {
  language: {
    words_they_use: ["handoff", "bottleneck", "month end", "rework"],
    problem_language: ["nobody owns the process"],
  },
  psychographics: {
    pains: ["manual reconciliation", "handoff failures"],
    fears: ["losing the ops lead"],
  },
  objections_and_trust: {
    objections: [{ verbatim: "we tried automation and it broke" }],
  },
};

describe("selectAtoms", () => {
  it("ranks story and contrarian atoms first for attract", () => {
    const atoms = [
      atom({ id: "a", type: "claim", text: "Automation is useful for most teams." }),
      atom({ id: "b", type: "story", text: "A client called at 6am about a failed handoff." }),
      atom({
        id: "c",
        type: "contrarian_take",
        text: "Most bottleneck problems are ownership problems.",
      }),
    ];

    const selected = selectAtoms(atoms, "attract", icp, 2);
    const ids = selected.map((item) => item.atom.id);
    expect(ids).toEqual(expect.arrayContaining(["b", "c"]));
    expect(ids).not.toContain("a");
  });

  it("ranks objections and statistics first for convert", () => {
    const atoms = [
      atom({ id: "a", type: "story", text: "A long story about a client lunch." }),
      atom({
        id: "b",
        type: "objection",
        text: "We tried automation and it broke after three months.",
      }),
      atom({
        id: "c",
        type: "statistic",
        text: "Invoice reconciliation fell from 14 to 3 hours per week.",
      }),
    ];

    const ids = selectAtoms(atoms, "convert", icp, 2).map((item) => item.atom.id);
    expect(ids).toContain("b");
    expect(ids).toContain("c");
  });

  it("boosts atoms that use the audience vocabulary", () => {
    const atoms = [
      atom({ id: "a", type: "claim", text: "Processes should be documented properly." }),
      atom({ id: "b", type: "claim", text: "The handoff is where the bottleneck appears." }),
    ];

    const selected = selectAtoms(atoms, "nurture", icp, 1);
    expect(selected[0].atom.id).toBe("b");
    expect(selected[0].reasons.some((reason) => reason.startsWith("audience:"))).toBe(
      true,
    );
  });

  it("diversifies types with a cap of three per type", () => {
    const atoms = Array.from({ length: 8 }, (_, index) =>
      atom({
        id: `claim-${index}`,
        type: "claim",
        text: `A distinct claim number ${index} about handoffs and ownership.`,
      }),
    );

    const selected = selectAtoms(atoms, "attract", icp, 8);
    expect(selected).toHaveLength(3);
    expect(selected.every((item) => item.atom.type === "claim")).toBe(true);
  });

  it("respects the limit and never returns duplicates", () => {
    const atoms = Array.from({ length: 10 }, (_, index) =>
      atom({
        id: `atom-${index}`,
        type: index % 2 === 0 ? "story" : "framework",
        text: `Distinct content ${index} about handoffs.`,
      }),
    );

    const selected = selectAtoms(atoms, "nurture", icp, 4);
    expect(selected).toHaveLength(4);
    expect(new Set(selected.map((item) => item.atom.id)).size).toBe(4);
  });

  it("returns an empty list for no atoms", () => {
    expect(selectAtoms([], "attract", icp)).toEqual([]);
  });
});
