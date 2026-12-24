export const ATOM_TYPES = [
  "story",
  "claim",
  "contrarian_take",
  "statistic",
  "framework",
  "quote",
  "client_anecdote",
  "objection",
  "metaphor",
  "actionable_step",
] as const;

export type AtomType = (typeof ATOM_TYPES)[number];

export const ATOM_DESCRIPTIONS: Record<AtomType, string> = {
  story:
    "A specific narrated moment with a person, place or sequence of events. Not a summary.",
  claim: "A defensible assertion about how something works.",
  contrarian_take: "A position that explicitly contradicts common practice or belief.",
  statistic: "A number with enough context to be meaningful (what, where, when).",
  framework: "A named or clearly structured way of doing something, with steps or parts.",
  quote: "A verbatim sentence worth repeating, attributable in the source.",
  client_anecdote: "An observed client situation with an outcome, ideally with numbers.",
  objection: "A stated or implied resistance, in the language of the person holding it.",
  metaphor: "An analogy the speaker uses to explain something.",
  actionable_step: "A concrete instruction someone could follow this week.",
};
