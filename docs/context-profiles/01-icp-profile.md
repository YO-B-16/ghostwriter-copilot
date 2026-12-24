# Ideal Client Profile (ICP) — Deep Questioning Framework & JSON Template

**Profile type:** `icp_profile`
**Consumed by:** post brief generation, purpose routing (attract/nurture/convert), hook selection, objection handling, proof selection, CTA selection, channel adaptation.
**Source of truth:** the founder. The bot interviews the founder *about* the client. Every claim must be tagged `observed` (real client data, message, call, comment), `inferred` (founder's belief), or `assumed` (needs validation).

---

## 0. Interview Protocol (how the bot must run this)

1. **One section at a time.** Never dump the whole questionnaire. 3–5 questions per turn maximum.
2. **Ask for a specific instance before accepting a general claim.** "Name the last person this happened to" precedes any abstraction.
3. **Demand the client's own words.** The bot must capture verbatim quotes (DMs, emails, call transcripts, comments, reviews) and store them as `verbatim_quotes`, not paraphrase them.
4. **Tag every claim** with `evidence.type` and `confidence`. A field with no evidence stays `null` + goes into `open_questions`. Never fill a gap with a plausible guess.
5. **Push back on generic answers.** If the answer could describe any B2B buyer, it is not an ICP. Ask: "What is true of *your* best clients that is false of the average person in that role?"
6. **Triangulate.** Ask the same thing three ways: what they say, what they do, what they paid for.
7. **Separate segments early.** If two client types have different triggers, they are two ICPs. Do not merge them into one profile.
8. **Reflect back in their language**, then ask: "Would they recognize themselves in that sentence, or would they say 'that's not me'?"

**Extraction targets (must be captured verbatim where possible):**
exact complaints, exact objections, exact phrases used to describe the problem, exact outcomes they asked for, numbers they quote (revenue, headcount, hours), tools they name, communities they belong to, creators they follow, what they said right before buying, what they said right before saying no.

---

## 1. Definition, Segmentation & Boundary

**Objective:** produce a narrow, falsifiable definition of who the ICP is and who they are not.

**Core questions**
1. "Name the three best clients or customers you've ever had. What did they have in common that your average buyer didn't?"
2. "What was true about their situation in the 30 days *before* they came to you?"
3. "If you could only serve one type of buyer for the next two years, who would it be — described by situation, not by job title?"
4. "Who have you taken on that you should have refused? What was the warning sign you ignored?"
5. "What do people assume your ICP is, that is actually wrong?"

**Follow-up probes**
- "Is that a demographic fact or a situational fact? Which one predicts buying?"
- "If I gave you 100 people matching that description, how many would be a fit? Why not more?"
- "What do the good ones have that the bad ones lack — budget, urgency, authority, belief, or timing?"
- "Which segment pays the most, which refers the most, and which is the most enjoyable? They are rarely the same."

**Evidence required:** at least 3 named real clients/accounts (anonymized is fine) + one disqualification story with a concrete warning sign.

**Red flags:** "B2B companies", "founders and marketers", "anyone who wants to grow", demographic-only definitions, no disqualifiers.

---

## 2. Trigger & Situation

**Objective:** identify the event that converts latent pain into active search.

**Core questions**
1. "What happened in their business or life that made them start looking *now* rather than six months ago?"
2. "What had they already tried before they found you? What did it cost them — money, time, credibility?"
3. "What is the cost of them doing nothing for another 6 months?"
4. "What time pressure are they under that they didn't create themselves?"

**Follow-up probes**
- "Is that a recurring trigger (quarter end, funding, hiring) or a one-off event (a lost client, a failed launch)?"
- "Who or what do they blame for the problem before they meet you?"
- "What would have to happen for them to decide this is urgent this week?"

**Evidence required:** a described sequence — situation → trigger → search → shortlist → decision. If the founder cannot describe the sequence, the ICP is not yet understood.

**Red flags:** "they want to grow", "they're frustrated", no trigger, no prior attempt, no cost of inaction.

---

## 3. Jobs To Be Done

**Objective:** separate the functional job from the emotional and social jobs, including the one they would never say out loud.

**Core questions**
1. "What are they literally hiring you to produce? What is the deliverable they think they're buying?"
2. "What do they want to *feel* when it's done — relief, control, status, safety, vindication?"
3. "What do they want other people to think about them once it works?"
4. "What is the job they'd never admit is the real reason they're buying?"

**Follow-up probes**
- "If your solution worked perfectly but nobody knew they used you, would they still buy?"
- "What are they afraid people will find out if they don't fix this?"
- "What is the 'safe' alternative they'd choose if you didn't exist — including doing nothing?"

**Evidence required:** at least one functional, one emotional, and one social job, each with a supporting quote or observed behavior.

**Red flags:** only functional jobs, no social/status dimension, no "do nothing" alternative.

---

## 4. Awareness & Market Sophistication

**Objective:** place the segment on Schwartz's awareness ladder and the market's sophistication stage, because this determines the opening move of every post.

**Core questions**
1. "When they first hear from you, do they know they have a problem, do they know solutions exist, or do they know your specific offer?"
2. "What do they believe the *cause* of the problem is? What do they believe the *solution category* is?"
3. "How many similar offers have they already seen? What makes them roll their eyes now?"
4. "What claim in your space has been made so often it no longer lands?"

**Follow-up probes**
- "Which piece of jargon do they already use fluently, and which one makes them feel stupid?"
- "What is the last thing they bought in this category, and did it work?"
- "If you said [core claim], would they nod or dismiss it? Why?"

**Mapping rule (store in JSON):**
`unaware` → educate, name the problem, no offer.
`problem_aware` → agitate, reframe cause, introduce mechanism.
`solution_aware` → differentiate mechanism, proof, comparison.
`product_aware` → objections, risk reversal, specific outcome.
`most_aware` → offer, deadline, remove friction.

**Red flags:** claiming "most aware" for a cold audience, no evidence of prior exposure, no awareness differentiation between segments.

---

## 5. Pains, Fears, Shame & Anger

**Objective:** collect the emotional vocabulary and the specific 3am thoughts, in their words.

**Core questions**
1. "It's 3am and they're awake. What exact sentence is running in their head?"
2. "What do they pretend not to care about but clearly do?"
3. "What would they be embarrassed to admit to a peer about this problem?"
4. "What injustice or unfairness in their situation makes them angry?"
5. "What have they been told that is flat-out wrong, and what did believing it cost them?"

**Follow-up probes**
- "Is that fear about losing something, or about being seen a certain way?"
- "What is the story they tell themselves about why they haven't fixed it yet?"
- "What are they quietly envious of? Whose success stings?"
- "What would they never say in public but would say in a DM?"

**Evidence required:** at least 5 verbatim phrases in the client's language, each tagged with source. Phrases must be *their* words, not the founder's summary.

**Red flags:** generic pains ("too busy", "not enough leads"), no shame dimension, no anger dimension, founder's language instead of client's.

---

## 6. Beliefs, Worldview & "Lies They've Been Told"

**Objective:** map the belief system the content must either validate or bridge from.

**Core questions**
1. "What do they believe about how this problem gets solved that is outdated or wrong?"
2. "What do they believe about people like you — consultants, agencies, tools, AI?"
3. "What do they believe about money, risk, and speed? Which one do they over-index on?"
4. "What would they have to stop believing before they could see your solution as the obvious choice?"
5. "What do they believe success will *feel* like, and how is that wrong?"

**Follow-up probes**
- "What's the belief that makes them buy from a competitor instead of you?"
- "What's the belief that makes them buy from you instead of doing it themselves?"
- "Which of their beliefs do you actually agree with? Which do you need to challenge directly?"

**Evidence required:** a `beliefs_to_validate` list and a `beliefs_to_shift` list, each with the post angle that would shift it.

**Red flags:** no distinction between beliefs to validate and beliefs to challenge, no "buy from competitor" belief, no self-do belief.

---

## 7. Objections, Resistance & Trust Barriers

**Objective:** produce a ranked objection library in the client's own words, with the proof that neutralizes each.

**Core questions**
1. "What are the top 10 objections you hear, in the order you hear them? Say them the way the client says them."
2. "Which objection is really about trust, which is about price, and which is about internal politics?"
3. "What proof do they demand before they believe anything? What proof do they dismiss?"
4. "Who do they already trust in this space, and what do those people have in common?"
5. "What would make them instantly skeptical of you?"

**Follow-up probes**
- "What did a client say right before they said no?"
- "What did a client say right before they said yes?"
- "Which objection do you answer badly today?"
- "What's the unspoken objection they never say out loud?"

**Evidence required:** objections ranked, each with `verbatim`, `type` (trust/price/authority/timing/risk/identity), `proof_that_works`, `proof_that_fails`.

**Red flags:** fewer than 5 objections, objections written in marketing language, no proof mapping, no "no" quote.

---

## 8. Buying Process & Decision Context

**Objective:** model how the purchase actually happens.

**Core questions**
1. "Are they the decision maker, the recommender, or the blocker? Who else has to say yes?"
2. "What's their budget range, and whose budget is it?"
3. "How long from first contact to payment? What happens in between?"
4. "What alternatives do they compare you to — including hiring, DIY, a tool, or nothing?"
5. "What are the switching costs and the personal risk to them if this fails?"

**Follow-up probes**
- "What does their approval process look like — one person or a committee?"
- "What do they need to show their boss to justify this?"
- "What's the smallest first commitment they'll make?"

**Evidence required:** decision role, typical cycle length, budget band, alternatives, personal risk.

**Red flags:** assuming a single decision maker, no budget context, no alternatives, no internal selling step.

---

## 9. Information Diet & Behavior

**Objective:** know where they already pay attention and what format earns it.

**Core questions**
1. "Which 5 creators, newsletters, or podcasts do they actually consume? Not the ones they claim."
2. "What do they scroll past, save, share, and comment on? Why each?"
3. "What time of day and on what device are they on LinkedIn or X?"
4. "What communities or Slack/Discord groups are they in?"
5. "What content format do they trust most — case study, teardown, contrarian take, tutorial, personal story?"

**Follow-up probes**
- "What do they save but never read?"
- "What makes them comment instead of just liking?"
- "What do they share to look smart to their peers?"

**Evidence required:** named channels/creators, format preferences, one observed behavior (saved/commented/shared).

**Red flags:** "they're on LinkedIn", no named sources, no behavior distinction.

---

## 10. Language & Vocabulary

**Objective:** build the lexicon the copy must use and the lexicon it must avoid.

**Core questions**
1. "What words do they use for the problem, the outcome, and the alternative? Give me their version, not yours."
2. "What words make them tune out or distrust you?"
3. "How technical are they? What jargon is safe, and what jargon is showing off?"
4. "What metaphors or analogies do they already use to explain their world?"

**Follow-up probes**
- "How would they describe their problem to a peer over coffee?"
- "What's the phrase they use that you'd never put in a headline because it sounds unpolished — but it's exactly right?"
- "What do they call your category?"

**Evidence required:** `words_they_use` (≥10), `words_to_avoid` (≥5), `jargon_tolerance`, `reading_level`, `metaphors`.

**Red flags:** founder's vocabulary, no avoided words, no reading-level estimate.

---

## 11. Transformation & Success

**Objective:** define before/after in functional, emotional, social, and identity terms so posts can sell the change, not the feature.

**Core questions**
1. "Describe them before: what does a normal Tuesday look like, and what do they feel at the end of it?"
2. "Describe them after: what's different in the work, the numbers, the relationships, and how they see themselves?"
3. "What would they tell a peer after it worked — the exact sentence?"
4. "What would make them say it didn't work, even if the numbers were fine?"

**Follow-up probes**
- "What's the first measurable change, and the first felt change?"
- "What identity do they get to claim once this is solved?"
- "What do they lose by succeeding? (more work, more visibility, more responsibility)"

**Evidence required:** four-state before/after (functional, emotional, social, identity), plus a testimonial-style sentence.

**Red flags:** only business metrics, no identity shift, no cost of success.

---

## 12. Anti-ICP & Disqualifiers

**Objective:** make the boundary explicit so generation never writes for the wrong person.

**Core questions**
1. "Describe the client who drains you. What do they believe, value, or demand differently?"
2. "What are the 5 red flags in the first conversation?"
3. "Who do you refuse to serve, and why? What does serving them cost you?"
4. "Who is adjacent but wrong — close enough to confuse the messaging?"

**Follow-up probes**
- "What do they want that you deliberately don't provide?"
- "What expectation, if present, guarantees a bad outcome?"

**Evidence required:** ≥5 disqualifiers, each with a reason and the messaging risk if ignored.

**Red flags:** "we serve everyone", no reason attached to disqualifiers.

---

## 13. Evidence, Confidence & Open Questions

**Objective:** make the profile auditable.

**Rules**
- Every non-trivial field carries `evidence` and `confidence`.
- `observed` > `inferred` > `assumed`. Never silently upgrade.
- Contradictions between sources are recorded, not resolved by guessing.
- Fields below `confidence: medium` are excluded from hard claims in generated posts.

**Core questions**
1. "Which of these statements would you bet money on, and which are you guessing?"
2. "Where do your best clients disagree with each other?"
3. "What would you need to see to change your mind about this profile?"

---

## 14. Content Implications (derived, not asked)

The bot must derive these from the sections above and store them in the profile:

- `hook_material`: the 3am thought, the shame, the anger, the forbidden belief.
- `proof_required`: objection → proof mapping.
- `cta_policy`: what CTA is credible at each awareness level.
- `topics_to_own`: where the founder's mechanism intersects the ICP's beliefs.
- `topics_to_avoid`: regulated claims, political, personal, client-confidential.
- `purpose_fit`: which segments are worth attracting vs. nurturing vs. converting, and why.

---

## JSON Template

```json
{
  "profile_type": "icp_profile",
  "schema_version": "1.0.0",
  "metadata": {
    "icp_name": "",
    "one_line_definition": "",
    "profile_purpose": "",
    "segment_rank": 1,
    "profile_version": "",
    "last_updated": "",
    "owner": "",
    "overall_confidence": "low",
    "sources": [
      {
        "type": "client_call",
        "reference": "",
        "date": "",
        "notes": ""
      }
    ],
    "open_questions": []
  },
  "definition": {
    "situation_based_definition": "",
    "demographics": {
      "age_range": "",
      "location": [],
      "languages": [],
      "education": "",
      "income_or_budget": ""
    },
    "firmographics": {
      "company_size": "",
      "revenue_range": "",
      "industries": [],
      "business_model": "",
      "geography": [],
      "tech_stack": [],
      "team_context": ""
    },
    "role_context": {
      "titles": [],
      "seniority": "",
      "reports_to": "",
      "team_size": "",
      "owns_metrics": [],
      "daily_reality": "",
      "calendar_pressure": ""
    },
    "segments": [
      {
        "name": "",
        "definition": "",
        "why_it_pays": "",
        "why_it_refers": "",
        "why_it_is_enjoyable": "",
        "priority": "primary"
      }
    ],
    "named_examples": [
      {
        "label": "",
        "context": "",
        "outcome": "",
        "anonymized": true
      }
    ]
  },
  "trigger_and_situation": {
    "trigger_events": [],
    "recurring_vs_one_off": "",
    "prior_attempts": [
      {
        "attempt": "",
        "cost": "",
        "why_it_failed": ""
      }
    ],
    "cost_of_inaction": "",
    "urgency_source": "",
    "buying_sequence": [
      "situation",
      "trigger",
      "search",
      "shortlist",
      "decision"
    ]
  },
  "jobs_to_be_done": {
    "functional_jobs": [],
    "emotional_jobs": [],
    "social_jobs": [],
    "unspoken_job": "",
    "do_nothing_alternative": "",
    "hiring_criteria": []
  },
  "awareness_and_sophistication": {
    "primary_awareness_level": "problem_aware",
    "awareness_by_segment": [
      {
        "segment": "",
        "level": "",
        "what_they_know": "",
        "what_they_misbelieve": ""
      }
    ],
    "market_sophistication_stage": 1,
    "claims_that_no_longer_land": [],
    "jargon_fluency": "",
    "opening_move_implication": ""
  },
  "psychographics": {
    "pains": [],
    "fears": [],
    "shames": [],
    "angers": [],
    "frustrations": [],
    "keeps_them_awake_at_night": [],
    "quiet_envy": [],
    "identity_threats": [],
    "lies_theyve_been_told": [],
    "beliefs_to_validate": [],
    "beliefs_to_shift": [],
    "worldview_summary": "",
    "self_story_about_why_not_fixed": ""
  },
  "objections_and_trust": {
    "objections": [
      {
        "rank": 1,
        "verbatim": "",
        "type": "trust",
        "underlying_fear": "",
        "proof_that_works": "",
        "proof_that_fails": "",
        "handling_angle": ""
      }
    ],
    "trusted_sources": [],
    "instant_skepticism_triggers": [],
    "proof_hierarchy": [],
    "unspoken_objection": ""
  },
  "buying_process": {
    "decision_role": "",
    "decision_committee": [],
    "budget_range": "",
    "budget_owner": "",
    "typical_cycle_length": "",
    "evaluation_criteria": [],
    "alternatives_considered": [],
    "switching_costs": [],
    "personal_risk_if_it_fails": "",
    "smallest_first_commitment": ""
  },
  "information_diet": {
    "creators_followed": [],
    "publications": [],
    "podcasts": [],
    "communities": [],
    "platform_behavior": {
      "linkedin": "",
      "x": "",
      "other": ""
    },
    "scroll_save_share_comment": {
      "scrolls_past": [],
      "saves": [],
      "shares": [],
      "comments_on": []
    },
    "preferred_formats": [],
    "consumption_times": ""
  },
  "language": {
    "words_they_use": [],
    "words_to_avoid": [],
    "problem_language": [],
    "outcome_language": [],
    "category_language": "",
    "jargon_tolerance": "",
    "reading_level": "",
    "metaphors": [],
    "verbatim_quotes": [
      {
        "quote": "",
        "source_type": "",
        "context": "",
        "date": ""
      }
    ]
  },
  "transformation": {
    "before": {
      "functional": "",
      "emotional": "",
      "social": "",
      "identity": ""
    },
    "after": {
      "functional": "",
      "emotional": "",
      "social": "",
      "identity": ""
    },
    "first_measurable_change": "",
    "first_felt_change": "",
    "testimonial_sentence": "",
    "cost_of_success": ""
  },
  "anti_icp": {
    "description": "",
    "red_flags": [],
    "disqualifiers": [
      {
        "signal": "",
        "reason": "",
        "messaging_risk": ""
      }
    ],
    "adjacent_but_wrong": []
  },
  "content_implications": {
    "hook_material": [],
    "proof_required_by_objection": [],
    "cta_policy_by_awareness": [
      {
        "awareness_level": "",
        "credible_cta": "",
        "forbidden_cta": ""
      }
    ],
    "topics_to_own": [],
    "topics_to_avoid": [],
    "purpose_fit": {
      "attract": "",
      "nurture": "",
      "convert": ""
    }
  },
  "evidence": {
    "observed": [],
    "inferred": [],
    "assumed": [],
    "contradictions": []
  },
  "validation": {
    "confidence_by_section": {},
    "fields_below_medium_confidence": [],
    "next_validation_steps": []
  }
}
```

---

## Completion Checklist (bot must not mark the profile "complete" until true)

- [ ] Situation-based definition exists and a demographic-only definition was rejected.
- [ ] ≥3 named examples, ≥1 disqualification story.
- [ ] Trigger → search → decision sequence is describable in order.
- [ ] Functional, emotional, social, and unspoken jobs captured.
- [ ] Awareness level set per segment, with evidence.
- [ ] ≥5 verbatim client quotes, source-tagged.
- [ ] ≥5 ranked objections, each with working proof and failing proof.
- [ ] Trusted sources named, skepticism triggers named.
- [ ] Decision role, budget, cycle length, alternatives documented.
- [ ] `words_they_use` ≥10, `words_to_avoid` ≥5.
- [ ] Before/after in four dimensions + testimonial sentence.
- [ ] ≥5 disqualifiers with reasons.
- [ ] Every low-confidence field is listed in `open_questions`.
- [ ] Founder has read the profile back and confirmed "this is them, not a generic buyer".

---

## Rendering Contract (how this profile enters a generation prompt)

Never inject the raw JSON. Render a compact brief:

```
ICP: {one_line_definition}
Segment: {active segment}
Awareness: {level} | Sophistication: {stage}
Situation/trigger: {trigger_events[0..2]}
Core pain (their words): {verbatim_quotes[0..3]}
Belief to validate: {...} | Belief to shift: {...}
Top objections: {objections[0..3] with proof_that_works}
Proof they trust: {proof_hierarchy[0..3]}
Language: use {...}; avoid {...}
Transformation: {before.functional} -> {after.functional}; identity: {before.identity} -> {after.identity}
Forbidden: {topics_to_avoid}, {disqualifiers}
```

Token budget target: ≤ 350 tokens. Anything not in the rendered brief is not allowed to drive the post.
