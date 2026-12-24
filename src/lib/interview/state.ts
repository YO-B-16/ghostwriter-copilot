import {
  PROFILE_LABELS,
  PROFILE_SECTIONS,
  type ProfileType,
} from "@/lib/schemas/profiles";

export type SectionGuide = {
  key: string;
  label: string;
  objective: string;
  questions: string[];
};

type Override = { objective: string; questions: string[] };

function humanize(key: string): string {
  return key.replaceAll("_", " ");
}

const OVERRIDES: Partial<Record<ProfileType, Record<string, Override>>> = {
  personal_profile: {
    identity: {
      objective:
        "Establish who is speaking, from which chapter of their life, and what identity they are growing into.",
      questions: [
        "Describe the moment you stopped doing what was expected and started doing this. What did you tell yourself?",
        "What title or label do you reject, even though it would help you commercially?",
        "What are you pretending not to want?",
      ],
    },
    worldview: {
      objective:
        "Extract beliefs that are non-obvious and that the founder has acted on, with the cost of holding them.",
      questions: [
        "What do most people in your field believe that you think is wrong? Give me a time you acted on that.",
        "What belief did you have to abandon to get your current results?",
        "What would change your mind about your strongest belief?",
      ],
    },
    values: {
      objective:
        "Capture ranked values and the lines the founder will not cross, evidenced by a real cost.",
      questions: [
        "Tell me about a time you lost money or an opportunity because of a line you wouldn't cross.",
        "What do you judge other people for, and what do you forgive easily?",
        "What would make you quit your own business?",
      ],
    },
    communication_identity: {
      objective:
        "Capture how the founder argues, explains, jokes and disagrees — the mechanics of voice, not adjectives.",
      questions: [
        "How do you argue when you're sure you're right, and how do you argue when you're unsure?",
        "What metaphors or analogies do you reach for repeatedly?",
        "What does a phrase you overuse sound like, and what would you never say?",
      ],
    },
    voice_style_card: {
      objective:
        "Derive concrete rules from real writing samples: rhythm, openings, closings, punctuation, banned words.",
      questions: [
        "Read a paragraph you actually published. Where does it stop sounding like you?",
        "How do you open a piece, and how do you close an argument?",
        "What words make you cringe when a competitor uses them?",
      ],
    },
    boundaries: {
      objective:
        "Encode forbidden topics, claims, attributions and confidentiality rules as hard constraints.",
      questions: [
        "What topics are off-limits in public, and why?",
        "What claims can you not make about clients, results or credentials?",
        "What would you be embarrassed to see attributed to you?",
      ],
    },
    credibility: {
      objective:
        "Build the story bank and the proof that makes first-person claims credible, with numbers and costs.",
      questions: [
        "What's the failure you still think about, and what did it permanently change?",
        "What result are you most proud of, and what did it actually take?",
        "What do people get wrong about your success?",
      ],
    },
  },

  icp_profile: {
    definition: {
      objective:
        "Produce a narrow, falsifiable definition based on situation, with named examples and exclusions.",
      questions: [
        "Name the three best clients you've had. What did they have in common that your average buyer didn't?",
        "If you could only serve one type of buyer for two years, who would it be — described by situation?",
        "Who have you taken on that you should have refused? What was the warning sign?",
      ],
    },
    trigger_and_situation: {
      objective:
        "Identify the event that turns latent pain into active search, and what happened just before.",
      questions: [
        "What happened in their business in the 30 days before they looked for you?",
        "What had they already tried, and what did it cost them?",
        "What's the cost of doing nothing for another six months?",
      ],
    },
    psychographics: {
      objective:
        "Collect the 3am thoughts, shames, fears and anger in the client's own words.",
      questions: [
        "It's 3am and they're awake. What exact sentence is running in their head?",
        "What would they be embarrassed to admit to a peer about this problem?",
        "What injustice in their situation makes them angry?",
      ],
    },
    objections_and_trust: {
      objective:
        "Build a ranked objection library in the client's words, with the proof that neutralises each.",
      questions: [
        "What are the top objections you hear, said the way the client says them?",
        "What proof do they demand before believing anything, and what proof do they dismiss?",
        "What did a client say right before they said no?",
      ],
    },
    language: {
      objective:
        "Capture the client's vocabulary for the problem, outcome and alternatives, plus words to avoid.",
      questions: [
        "What words do they use for the problem and the outcome — their version, not yours?",
        "What words make them tune out or distrust you?",
        "How would they describe this to a peer over coffee?",
      ],
    },
    transformation: {
      objective:
        "Define before and after in functional, emotional, social and identity terms.",
      questions: [
        "Describe them before: what does a normal Tuesday feel like?",
        "What's different after — in the work, the numbers, the relationships, how they see themselves?",
        "What would they tell a peer after it worked, in one sentence?",
      ],
    },
    anti_icp: {
      objective:
        "Make the boundary explicit with red flags and the messaging risk of ignoring them.",
      questions: [
        "Describe the client who drains you. What do they believe or demand differently?",
        "What are the five red flags in the first conversation?",
        "Who is adjacent but wrong — close enough to confuse the messaging?",
      ],
    },
  },

  business_context: {
    identity: {
      objective:
        "Establish what the business is, how it makes money, and at what stage, with numbers.",
      questions: [
        "Describe the business in one sentence a smart outsider would understand — without 'solutions'.",
        "What are all the ways money enters the business today, ranked by revenue and reliability?",
        "What percentage of revenue comes from your top client?",
      ],
    },
    offers: {
      objective:
        "Map the offer ladder, the transformation each offer delivers, and the delivery bottleneck.",
      questions: [
        "List every offer with price, duration and what the client walks away with.",
        "Which offer is the best economic engine, and which is the best proof engine?",
        "What is the smallest paid commitment someone can make?",
      ],
    },
    positioning: {
      objective:
        "Name the category, the mechanism, the rejected assumption and who the business is not for.",
      questions: [
        "What do you do that no one else does in exactly the same way? Name the mechanism.",
        "What industry assumption do you deliberately reject?",
        "What is the one sentence a client repeats to a colleague about you?",
      ],
    },
    proof: {
      objective:
        "Build a claimable proof bank with dates, numbers and permission levels.",
      questions: [
        "What are five results you could defend in public? Give numbers and dates.",
        "For each, what can you legally say — named, anonymized, or not at all?",
        "What claim would you struggle to defend if a journalist called?",
      ],
    },
    economics: {
      objective:
        "Understand margins, runway and the financial constraint well enough not to promise impossible outcomes.",
      questions: [
        "What is a healthy project margin, and what erodes it?",
        "How many months of runway does the current cost base buy?",
        "What would make the business unprofitable at current pricing?",
      ],
    },
  },

  brand_voice: {
    relationship: {
      objective:
        "Define who the brand is to the reader and what shift it creates in them.",
      questions: [
        "What relationship are you establishing — trusted advisor, challenging mentor, or peer?",
        "What should the reader feel about themselves after reading?",
        "What authority are you refusing?",
      ],
    },
    stance: {
      objective:
        "Define what the brand stands for and argues against, including the cost of the stance.",
      questions: [
        "What does this brand believe that most of the market does not?",
        "What popular practice does the brand actively argue against?",
        "What position would you defend even if it cost you clients?",
      ],
    },
    language: {
      objective:
        "Turn voice into rules: signature phrases, banned phrases, rhythm, jargon policy.",
      questions: [
        "What words and phrases are signature to the brand? Where did they come from?",
        "What words make you cringe when a competitor uses them?",
        "What's the sentence length and rhythm you naturally produce?",
      ],
    },
    rhetoric: {
      objective:
        "Capture how the brand argues, proves and handles disagreement, and which tactics are off-limits.",
      questions: [
        "How do you build an argument: claim first, story first, or objection first?",
        "What proof do you trust, and what proof feels manipulative?",
        "How do you handle a reader who disagrees?",
      ],
    },
    boundaries: {
      objective:
        "Define the anti-voice and the tones, topics and humour the brand must never use.",
      questions: [
        "Describe the brand voice you find most embarrassing in your industry. What makes it bad?",
        "What would you never say, even if it were true and effective?",
        "What would make a long-time reader lose trust instantly?",
      ],
    },
  },

  marketing_strategy: {
    market_thesis: {
      objective:
        "Define the market shift the brand rides and the timing argument, including the bear case.",
      questions: [
        "What change in the market makes your offer more relevant now than two years ago?",
        "What is the dominant narrative in your category, and where is it wrong?",
        "What's the strongest argument against your category?",
      ],
    },
    messaging: {
      objective:
        "Translate positioning into one core message and three ordered supports with proof.",
      questions: [
        "What is the one sentence a buyer should remember after seeing three posts?",
        "What are the three supporting messages, in priority order?",
        "Which message wins deals in the room but fails on the feed?",
      ],
    },
    segments: {
      objective:
        "Rank segments by economics and strategic value, with an entry offer and a repel list.",
      questions: [
        "Which segment pays fastest, which pays most, and which refers best?",
        "Which segment is the beachhead for the next 12 months?",
        "Which segment should your content deliberately repel?",
      ],
    },
    conversion: {
      objective:
        "Define the CTA ladder and what each rung qualifies, with conversion evidence.",
      questions: [
        "What is the CTA ladder from free content to paid engagement?",
        "What does each rung qualify — intent, budget, authority or fit?",
        "Which CTA produces the best clients, not the most leads?",
      ],
    },
    pillars: {
      objective:
        "Define 3–5 content pillars with a point of view, format and purpose mapping.",
      questions: [
        "What are the 3–5 topics you want to be the default reference for?",
        "For each, what is your distinct argument — not the topic?",
        "Which pillar is closest to the offer, and which is pure audience-building?",
      ],
    },
    measurement: {
      objective:
        "Define the metrics that matter, their baselines, and the trigger for changing strategy.",
      questions: [
        "What three numbers tell you content is working, in order?",
        "Which leading indicator predicts revenue 30–90 days out?",
        "What are you measuring that feels good but doesn't matter?",
      ],
    },
  },
};

function generic(type: ProfileType, key: string): Override {
  return {
    objective: `Capture ${humanize(key)} for the ${PROFILE_LABELS[type]} with concrete examples, mechanisms and constraints — not adjectives.`,
    questions: [
      `Give me a specific example that shows ${humanize(key)} in practice. What happened, what did you decide, and what did it cost?`,
      `What would someone who knows you well say is true about ${humanize(key)} that you would not say yourself?`,
      `What has changed about ${humanize(key)} in the last two years, and why?`,
    ],
  };
}

export function getGuides(type: ProfileType): SectionGuide[] {
  const overrides = OVERRIDES[type] ?? {};
  return PROFILE_SECTIONS[type].map((key) => {
    const guide = overrides[key] ?? generic(type, key);
    return {
      key,
      label: humanize(key),
      objective: guide.objective,
      questions: guide.questions,
    };
  });
}

export function nextMissingSection(
  type: ProfileType,
  missing: string[],
): SectionGuide | null {
  const guides = getGuides(type);
  return guides.find((guide) => missing.includes(guide.key)) ?? null;
}
