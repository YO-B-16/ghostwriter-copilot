import { describe, expect, it } from "vitest";
import { deepMerge } from "./merge";

describe("deepMerge", () => {
  it("merges nested objects without losing existing fields", () => {
    const base = { identity: { name: "Daniel", role: "Founder" } };
    const patch = { identity: { role: "Operator", city: "London" } };

    expect(deepMerge(base, patch)).toEqual({
      identity: { name: "Daniel", role: "Operator", city: "London" },
    });
  });

  it("replaces arrays instead of concatenating", () => {
    expect(deepMerge({ tags: ["a", "b"] }, { tags: ["c"] })).toEqual({ tags: ["c"] });
  });

  it("replaces scalars", () => {
    expect(deepMerge({ tone: "warm" }, { tone: "dry" })).toEqual({ tone: "dry" });
  });

  it("ignores undefined values", () => {
    expect(deepMerge({ a: 1 }, { a: undefined, b: 2 })).toEqual({ a: 1, b: 2 });
  });

  it("returns the patch when the base is not an object", () => {
    expect(deepMerge("text", { a: 1 })).toEqual({ a: 1 });
  });
});
