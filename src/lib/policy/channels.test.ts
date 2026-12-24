import { describe, expect, it } from "vitest";
import { CHANNEL_POLICIES, isChannel, validateChannelFit } from "./channels";

describe("channel fit", () => {
  it("accepts a short, well-formed LinkedIn post", () => {
    const text = [
      "Most founders write posts for the wrong reader.",
      "",
      "They optimise for peers instead of clients.",
      "",
      "Three things change when you write for a client:",
      "1. The hook names their week, not your insight.",
      "2. The proof is a result, not a credential.",
      "3. The CTA is one action, not a menu.",
    ].join("\n");

    expect(validateChannelFit(text, "linkedin")).toEqual([]);
  });

  it("rejects a LinkedIn post over the character limit", () => {
    const issues = validateChannelFit("a".repeat(3_001), "linkedin");
    expect(issues.map((issue) => issue.code)).toContain("too_long");
  });

  it("rejects an X post over 280 characters", () => {
    const issues = validateChannelFit("a".repeat(281), "x");
    expect(issues.map((issue) => issue.code)).toContain("too_long");
  });

  it("flags a hook that is too long", () => {
    const issues = validateChannelFit(`${"word ".repeat(40)}\nbody`, "linkedin");
    expect(issues.map((issue) => issue.code)).toContain("hook_too_long");
  });

  it("counts hashtags and links", () => {
    const hashtags = validateChannelFit(
      "post\n#one #two #three #four",
      "linkedin",
    );
    expect(hashtags.map((issue) => issue.code)).toContain("too_many_hashtags");

    const links = validateChannelFit(
      "post\nhttps://a.com https://b.com",
      "linkedin",
    );
    expect(links.map((issue) => issue.code)).toContain("too_many_links");
  });

  it("rejects empty posts", () => {
    expect(validateChannelFit("   ", "x")[0]?.code).toBe("empty");
  });

  it("publishes policies for both channels", () => {
    expect(CHANNEL_POLICIES.linkedin.maxChars).toBe(3_000);
    expect(CHANNEL_POLICIES.x.maxChars).toBe(280);
    expect(isChannel("linkedin")).toBe(true);
    expect(isChannel("tiktok")).toBe(false);
  });
});
