export const purposeSchema = ["attract", "nurture", "convert"] as const;
export type Purpose = (typeof purposeSchema)[number];

export const channelSchema = ["linkedin", "x"] as const;
export type Channel = (typeof channelSchema)[number];

export type PurposePolicy = {
  label: string;
  objective: string;
  audienceState: string;
  offerMention: "none" | "implicit" | "explicit";
  maxOfferMentions: number;
  allowedCtas: string[];
  forbiddenCtas: string[];
  structure: string[];
  proofRequired: string[];
  hookMoves: string[];
  forbiddenMoves: string[];
  successSignal: string;
};

/**
 * Purpose is a policy, not an adjective in a prompt. These rules are enforced
 * by the brief builder and the QA gates, not left to the model's goodwill.
 */
export const PURPOSE_POLICIES: Record<Purpose, PurposePolicy> = {
  attract: {
    label: "Attract",
    objective:
      "Earn the attention of the ICP by naming a problem or tension more precisely than they can name it themselves.",
    audienceState:
      "Cold to cool. They do not know the founder yet and are not evaluating an offer.",
    offerMention: "none",
    maxOfferMentions: 0,
    allowedCtas: [
      "follow for more",
      "share if this is useful",
      "save this",
      "ask a question in the comments",
      "state a disagreement",
    ],
    forbiddenCtas: [
      "book a call",
      "DM me",
      "link in comments",
      "buy",
      "apply now",
      "limited spots",
    ],
    structure: [
      "hook: a tension, a contrarian claim, or a specific observed detail",
      "reframe: what most people get wrong about it",
      "evidence: lived experience, an anecdote, or an observed pattern",
      "implication: what this changes for the reader",
      "open loop: a question or a stance that invites replies",
    ],
    proofRequired: [
      "first-hand experience or a specific observation",
      "no invented statistics",
    ],
    hookMoves: [
      "contrarian claim with a reason",
      "specific number tied to a concrete outcome",
      "a scene the ICP recognises from their own week",
      "a named mistake the founder has made",
    ],
    forbiddenMoves: [
      "pitching the offer",
      "vague motivation",
      "generic 'lessons learned' framing",
      "engagement bait without substance",
    ],
    successSignal:
      "An ICP reader saves, shares, or replies with their own version of the problem.",
  },

  nurture: {
    label: "Nurture",
    objective:
      "Deepen trust with proof, frameworks, and demonstrated judgment so the ICP starts treating the founder as a reference point.",
    audienceState:
      "Warm. They recognise the founder and are testing whether the thinking holds up.",
    offerMention: "implicit",
    maxOfferMentions: 1,
    allowedCtas: [
      "save the framework",
      "share with someone facing this",
      "ask how it would apply to their case",
      "follow for the next part",
    ],
    forbiddenCtas: ["DM me", "buy now", "limited spots", "countdown"],
    structure: [
      "promise: the specific change in understanding",
      "framework or mechanism, named",
      "worked example or teardown",
      "failure mode: where the framework breaks",
      "application: the smallest next step",
    ],
    proofRequired: [
      "a case, a teardown, or a before/after with real numbers",
      "one limitation stated honestly",
    ],
    hookMoves: [
      "name the framework and the outcome it produces",
      "contradict a popular method with a specific alternative",
      "open on a client moment that reveals the mechanism",
    ],
    forbiddenMoves: [
      "hard pitch",
      "framework with no failure mode",
      "unverifiable claims",
      "borrowed authority",
    ],
    successSignal:
      "An ICP reader references the framework later, or asks how it applies to them.",
  },

  convert: {
    label: "Convert",
    objective:
      "Move a product-aware reader to a concrete next step by removing risk and answering the objection they have not said out loud.",
    audienceState:
      "Hot. They know the offer exists and are weighing whether now is the moment.",
    offerMention: "explicit",
    maxOfferMentions: 2,
    allowedCtas: [
      "book a call",
      "apply",
      "reply with a keyword",
      "join the waitlist",
      "download the resource",
    ],
    forbiddenCtas: [
      "fake scarcity",
      "invented deadlines",
      "guaranteed results",
      "manipulative urgency",
    ],
    structure: [
      "outcome: the specific change, with a timeframe",
      "mechanism: why this works when the obvious approach does not",
      "proof: one detailed case, not a testimonial wall",
      "objection: name it, then answer it",
      "offer: what it is, who it is for, who it is not for",
      "risk: what happens if it is not a fit",
      "CTA: one action, stated plainly",
    ],
    proofRequired: [
      "one detailed case with numbers",
      "explicit disqualification (who this is not for)",
      "claims traceable to the founder's evidence",
    ],
    hookMoves: [
      "the outcome in the reader's words",
      "the cost of the status quo, quantified",
      "the objection stated before the offer",
    ],
    forbiddenMoves: [
      "multiple CTAs",
      "urgency with no real constraint",
      "claims the profile cannot support",
      "pitching to a cold audience",
    ],
    successSignal:
      "A qualified reader takes the single requested action, or self-disqualifies.",
  },
};

export function getPurposePolicy(purpose: Purpose): PurposePolicy {
  return PURPOSE_POLICIES[purpose];
}
