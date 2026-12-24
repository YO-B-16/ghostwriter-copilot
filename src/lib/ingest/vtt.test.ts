import { describe, expect, it } from "vitest";
import { parseVtt } from "./vtt";

describe("parseVtt", () => {
  it("keeps spoken text and drops timing and markup", () => {
    const vtt = [
      "WEBVTT",
      "",
      "00:00:00.000 --> 00:00:02.000",
      "Hello there.",
      "",
      "00:00:02.000 --> 00:00:04.000",
      "<c>This</c> is a test.",
      "",
    ].join("\n");

    expect(parseVtt(vtt)).toBe("Hello there. This is a test.");
  });

  it("removes duplicate lines from rolling captions", () => {
    const vtt = [
      "WEBVTT",
      "",
      "00:00:00.000 --> 00:00:02.000",
      "We map the handoff",
      "",
      "00:00:02.000 --> 00:00:04.000",
      "We map the handoff",
      "",
      "00:00:04.000 --> 00:00:06.000",
      "before we automate it.",
      "",
    ].join("\n");

    expect(parseVtt(vtt)).toBe("We map the handoff before we automate it.");
  });

  it("ignores cue identifiers, notes and settings", () => {
    const vtt = [
      "WEBVTT",
      "",
      "NOTE this is a comment",
      "",
      "cue-1",
      "00:00:00.000 --> 00:00:02.000 align:start position:10%",
      "Real content here.",
      "",
    ].join("\n");

    expect(parseVtt(vtt)).toBe("Real content here.");
  });

  it("decodes entities", () => {
    const vtt = ["WEBVTT", "", "00:00:00.000 --> 00:00:01.000", "R&D &amp; ops", ""].join(
      "\n",
    );
    expect(parseVtt(vtt)).toBe("R&D & ops");
  });

  it("returns an empty string for an empty track", () => {
    expect(parseVtt("WEBVTT\n\n")).toBe("");
  });
});
