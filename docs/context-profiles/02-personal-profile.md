# Personal Profile (Founder) — Deep Questioning Framework & JSON Template

**Profile type:** `personal_profile`
**Consumed by:** voice rendering, point-of-view selection, story selection, credibility claims, boundary enforcement, first-person stance, humor/edge calibration.
**Source of truth:** the founder, plus their real writing/speaking corpus. Every claim is tagged `observed` (artifact, recording, message), `self_reported`, or `inferred`.
**Rule:** this profile is about *how the founder thinks and sounds*, not a biography. If a field does not change how a post is written, it does not belong here.

---

## 0. Interview Protocol (how the bot must run this)

1. **Ask for moments, not adjectives.** "What's your tone?" is banned. "Describe the last time you changed your mind in public" is the pattern.
2. **Separate the public self from the private self.** Founders answer as their brand by default. The bot must explicitly ask for the version they'd say to a friend.
3. **Capture voice in the wild.** Ask for 3 raw voice notes or unedited messages, not polished copy. Polished copy hides the syntax.
4. **Ask for the cost.** Any belief, value, or decision claim without a cost attached is a slogan.
5. **Record contradictions.** "You said X here and Y there — which is true under pressure?" Do not average them.
6. **Never invent a field.** Unknown stays `null` and goes to `open_questions`.
7. **Reflect back in their syntax**, then ask: "Does that sound like you, or like a LinkedIn coach?"
8. **Stop when marginal questions stop changing the writing.** Depth is a means, not a score.

**Extraction targets (verbatim):**
recurring metaphors, sentence rhythm, how they open a story, how they close an argument, filler words they actually use, words they'd never use, the 3 stories they retell, the numbers they cite, the hill they die on, the joke they make when uncomfortable.

---

## 1. Identity & Becoming

**Objective:** establish who is speaking, from what chapter of their life, and what identity they are growing into. This sets the stance of every post.

**Core questions**
1. "Who are you when you're not performing for an audience?"
2. "Describe the moment you stopped doing what was expected and started doing this. What did you tell yourself in that moment?"
3. "What identity are you growing into that you haven't fully earned yet?"
4. "What title or label do you reject, even though it would help you commercially?"
5. "What would people who knew you ten years ago be most surprised by?"

**Follow-up probes**
- "What do you want to be known for, versus what are you actually known for right now?"
- "What part of your story do you usually leave out? Why?"
- "When you introduce yourself without your job title, what do you say?"
- "What are you pretending not to want?"

**Evidence required:** one specific scene with tension, a decision, and a cost. Not a summary.

**Red flags:** "I'm passionate about helping people", a résumé read aloud, no tension, no cost, no rejected identity.

---

## 2. Worldview, Beliefs & Contrarian Positions

**Objective:** extract the intellectual spine — what the founder believes that is non-obvious, and what they're willing to say in public.

**Core questions**
1. "What do most people in your field believe that you think is wrong? Give me a time you acted on that."
2. "What belief did you have to abandon to get your current results?"
3. "What do you believe about success, money, or work that would make your peers uncomfortable?"
4. "What are you unwilling to believe, even if the data suggests it?"
5. "What's the most expensive belief you hold?"

**Follow-up probes**
- "What's the evidence for that, and what would change your mind?"
- "Who disagrees with you most intelligently, and what's their best argument?"
- "Which of your beliefs is actually just a preference?"
- "What do you believe now that you'll be embarrassed about in five years?"

**Evidence required:** ≥3 contrarian beliefs, each with a story of acting on it and a counter-argument the founder can steelman.

**Red flags:** beliefs nobody disputes, beliefs with no behavioral consequence, ideology instead of experience.

---

## 3. Values, Non-Negotiables & Lines

**Objective:** define what the founder will and won't do, because this constrains every claim and CTA.

**Core questions**
1. "Tell me about a time you lost money or an opportunity because of a line you wouldn't cross."
2. "What do you judge other people for? What do you forgive easily that others don't?"
3. "Rank these under pressure: money, reputation, freedom, loyalty, being right."
4. "What would make you quit your own business?"
5. "What are you unwilling to sell, even if it sells?"

**Follow-up probes**
- "What's a value you claim but don't consistently practice? Where does it break?"
- "What do you enforce in your team that you don't enforce on yourself?"
- "What's the smallest compromise that would make you distrust someone?"

**Evidence required:** at least one story with a real cost; a ranked tradeoff list; a stated "would quit" condition.

**Red flags:** listed values with no cost, values that contradict the business model, no ranked tradeoffs.

---

## 4. Decision Architecture

**Objective:** model how the founder actually decides, so posts can show reasoning instead of conclusions.

**Core questions**
1. "Walk me through your most consequential recent decision. What did you look at, what did you ignore, and what felt right without being logical?"
2. "What do you decide on instinct every time? What is your instinct actually keying on?"
3. "What's a decision you got wrong that you'd make the same way again? Why?"
4. "How does your decision-making change under pressure versus with time?"
5. "What decision are you avoiding right now, and what are you telling yourself about it?"

**Follow-up probes**
- "What data do you trust, and what data do you privately dismiss?"
- "What's your regret pattern — action or inaction?"
- "What's reversible in your head, and what's irreversible? Do you treat them differently?"
- "Who do you call before a big decision, and what do you want them to say?"

**Evidence required:** one full decision walkthrough with alternatives considered; one decision the founder would repeat despite a bad outcome; one avoided decision.

**Red flags:** purely rational narrative, no ignored data, no avoided decision, no pattern across decisions.

---

## 5. Motivation, Energy & Relationship with Ambition

**Objective:** understand what actually drives the founder, because it determines what they sound like when they're honest versus performing.

**Core questions**
1. "What are you actually chasing — the outcome, or the feeling you think it will give you?"
2. "What work makes you lose track of time? What work makes you want to leave the room?"
3. "How do you relate to money, recognition, and status? Which one has cost you the most?"
4. "What does burnout look like in you specifically — not in general?"
5. "What are you afraid you'll become if you succeed?"

**Follow-up probes**
- "Whose success do you envy, and what does that tell you?"
- "What do you do when you're avoiding something important?"
- "What's the compliment that lands hardest? What's the one that means nothing?"
- "What would you do if the business could never grow beyond today?"

**Evidence required:** named drivers and drains, a concrete burnout episode, one envy data point, one fear about success.

**Red flags:** "I'm driven", "I love what I do", no envy, no fear, no drains.

---

## 6. Strengths, Taste & Unfair Advantages

**Objective:** identify what the founder sees and does better than others, and the taste that shows up in their writing.

**Core questions**
1. "What do you see in a situation that others consistently miss?"
2. "What do clients or peers come to you for that isn't in your job description?"
3. "What's a skill you have that you assume everyone has, but they don't?"
4. "Show me something you think is excellent and something you think is embarrassing, and explain why."
5. "What's an unfair advantage you have that isn't a skill — network, story, timing, access, obsession?"

**Follow-up probes**
- "Where did that ability come from? Was it chosen or forced?"
- "What's the limitation of that strength? Where does it make you wrong?"
- "What do you notice in other people's work that they don't notice themselves?"
- "What's your taste rule — the thing that makes you reject work that everyone else accepts?"

**Evidence required:** ≥3 advantages with origin and limitation; one taste judgment with reasoning; one example of the founder's own work that shows the taste.

**Red flags:** generic strengths, no limitation, no taste example, humility performance.

---

## 7. Scars, Failures & Credibility

**Objective:** build the story bank and the proof that makes first-person claims credible.

**Core questions**
1. "What's the failure you still think about? What did it permanently change in how you operate?"
2. "What result are you most proud of, and what did it actually take — including the parts that weren't pretty?"
3. "What do you know now that you paid dearly to learn?"
4. "What's a scar you're willing to talk about publicly, and what's one you're not?"
5. "What do people get wrong about your success?"

**Follow-up probes**
- "Give me the numbers, the timeline, and what broke along the way."
- "What did you tell yourself to survive it? Do you still believe that?"
- "What would you tell your past self — and what would he ignore?"
- "Which credential actually opens doors for you, and which one is decoration?"

**Evidence required:** ≥3 stories with numbers, timeline, cost, and lesson; one explicit public/private boundary.

**Red flags:** humblebrag failures, no numbers, no cost, no distinction between public and private scars.

---

## 8. Communication Identity

**Objective:** capture how the founder argues, explains, jokes, and disagrees — the mechanics of voice, not the vibe.

**Core questions**
1. "How do you argue when you're sure you're right? How do you argue when you're unsure?"
2. "What metaphors or analogies do you reach for repeatedly? Where do they come from?"
3. "How do you disagree with someone you respect without damaging the relationship?"
4. "What do you sound like when you're excited, teaching, and selling? How are those three different?"
5. "What do you do when you don't know something?"

**Follow-up probes**
- "How do you open a story? How do you end an argument?"
- "What's your relationship with profanity, emoji, and slang? Where's the line?"
- "Do you think in lists, scenes, or arguments? Show me."
- "What's a phrase you overuse? What's a phrase you'd never use?"
- "Read this paragraph aloud — where does it stop sounding like you?"

**Evidence required:** 3 unedited samples (voice note, DM, draft); a list of recurring phrases; a list of forbidden phrases; a description of the three registers (excited/teaching/selling) with an example of each.

**Red flags:** "conversational but professional", no samples, no forbidden phrases, brand voice instead of personal voice.

---

## 9. Creative & Writing Process

**Objective:** understand how the founder generates and edits, so the system can replicate the output rather than a generic version of it.

**Core questions**
1. "Where do your ideas actually come from? Walk me through the last one from trigger to draft."
2. "What do you do before you write? What's the draft you'd never publish?"
3. "When is a piece of writing good enough to ship? What's your internal test?"
4. "What do you edit out most often?"
5. "What do you refuse to write, even when it would perform?"

**Follow-up probes**
- "Do you write to think or think to write?"
- "What's the input diet that reliably produces ideas — reading, calls, arguments, walks?"
- "What's the last thing you wrote that you were proud of? What made it work?"
- "What's the last thing you published that you regret? Why?"

**Evidence required:** one full idea-to-draft trace; a shipping test; an editing pattern; a refusal with a reason.

**Red flags:** no process, "I just write", no refusal, no regret.

---

## 10. Boundaries, Ethics & Risk

**Objective:** enforce what the system must never generate in the founder's name.

**Core questions**
1. "What topics are off-limits in public? Why?"
2. "What claims can you not make about clients, results, or credentials?"
3. "What would you be embarrassed to see attributed to you?"
4. "What's your policy on naming clients, sharing numbers, and using other people's stories?"
5. "What legal, regulatory, or employer constraints apply to what you publish?"

**Follow-up probes**
- "What's the difference between confident and reckless in your field?"
- "What would a bad actor do with your profile if it leaked?"
- "What's the line between a strong opinion and a liability?"

**Evidence required:** a written list of forbidden topics, forbidden claims, forbidden attributions, and confidentiality rules.

**Red flags:** "nothing is off-limits", no claim policy, no client-confidentiality rule.

---

## 11. Contradictions & Anti-Profile

**Objective:** make the founder three-dimensional and prevent the system from producing a sanitized persona.

**Core questions**
1. "Where are you a hypocrite? What advice do you give that you don't follow?"
2. "Describe someone who is the opposite of you. What do you dislike about them?"
3. "When does your usual pattern not apply? What situations make you behave completely differently?"
4. "What's the tension you haven't resolved — the two things you want that conflict?"
5. "What do you believe in public but doubt in private?"

**Follow-up probes**
- "How have these patterns changed in the last 2–3 years? What's driving it?"
- "What would someone who dislikes you say is true about you?"
- "What's the accusation that stings because it's partly right?"

**Evidence required:** ≥3 contradictions, each with the context where each side shows up; one fair criticism the founder accepts.

**Red flags:** flawless self-portrait, no contradiction, no accepted criticism.

---

## 12. Direction, Goals & Becoming

**Objective:** connect the present voice to a trajectory, so posts can take a stance about the future.

**Core questions**
1. "What are you building toward in 12 months, and what identity does that require?"
2. "What would make you consider this a failure in three years?"
3. "What are you optimizing for that you'd be embarrassed to admit — freedom, status, proof, revenge?"
4. "What would you have to become to get there, and what would you have to give up?"
5. "What's the work you're avoiding because it would reveal whether you're actually good?"

**Follow-up probes**
- "What's the goal you say out loud, and the one you don't?"
- "What would you do differently if you knew it would work?"
- "What are you waiting for permission to do?"

**Evidence required:** measurable 12-month goal, a failure definition, an unspoken motive, an avoided test.

**Red flags:** vision-statement language, no failure definition, no unspoken motive.

---

## 13. Voice Corpus & Calibration

**Objective:** ground voice in artifacts, not self-description.

**Required inputs**
- 10–20 real posts/messages written by the founder, unedited.
- 3 voice notes or call recordings (transcribed).
- 5 pieces of writing the founder admires (not their own) — for taste direction.
- 5 pieces the founder finds embarrassing — for forbidden patterns.

**Calibration questions**
1. "Read this generated paragraph. Which sentence is not you, and why?"
2. "Which of these two versions sounds more like you? What's the difference?"
3. "What would you never say, even if it were true?"
4. "What's the sentence you'd be proud to have written?"

**Output:** `voice_style_card` (below) + `exemplar_post_ids` + `anti_exemplars`.

---

## JSON Template

```json
{
  "profile_type": "personal_profile",
  "schema_version": "1.0.0",
  "metadata": {
    "subject_name": "",
    "profile_version": "",
    "last_updated": "",
    "interview_sessions": [],
    "corpus_references": [],
    "overall_confidence": "low",
    "open_questions": []
  },
  "identity": {
    "full_name": "",
    "public_roles": [],
    "rejected_labels": [],
    "private_self_description": "",
    "origin_story": {
      "summary": "",
      "formative_moments": [
        {
          "moment": "",
          "period": "",
          "what_changed": "",
          "cost": "",
          "source": ""
        }
      ],
      "the_turn": "",
      "what_is_usually_left_out": ""
    },
    "current_chapter": "",
    "identity_becoming": "",
    "known_for": [],
    "want_to_be_known_for": [],
    "pretending_not_to_want": []
  },
  "worldview": {
    "contrarian_beliefs": [
      {
        "belief": "",
        "why_others_disagree": "",
        "evidence": "",
        "cost_of_holding_it": "",
        "story_of_acting_on_it": "",
        "steelman_of_opposition": "",
        "what_would_change_my_mind": ""
      }
    ],
    "abandoned_beliefs": [],
    "beliefs_about_success": [],
    "beliefs_about_money": [],
    "beliefs_about_work": [],
    "unwilling_to_believe": [],
    "intellectual_influences": [],
    "public_vs_private_doubt": []
  },
  "values": {
    "ranked_under_pressure": [
      {
        "value": "",
        "rank": 1
      }
    ],
    "non_negotiables": [],
    "lines_not_crossed": [],
    "story_of_cost": "",
    "what_i_judge_others_for": [],
    "what_i_forgive_easily": [],
    "would_quit_condition": "",
    "values_i_claim_but_break": [],
    "unwilling_to_sell": []
  },
  "decision_architecture": {
    "core_heuristics": [],
    "instinct_triggers": [],
    "data_i_trust": [],
    "data_i_ignore": [],
    "regret_pattern": "",
    "reversible_vs_irreversible": "",
    "decision_under_pressure": "",
    "decision_with_time": "",
    "most_consequential_decision": {
      "context": "",
      "options_considered": [],
      "what_i_ignored": "",
      "what_felt_right": "",
      "outcome": "",
      "would_repeat": true
    },
    "decision_avoided_now": "",
    "advisors": []
  },
  "motivation": {
    "actual_drivers": [],
    "stated_drivers": [],
    "energy_amplifiers": [],
    "energy_drains": [],
    "peak_state_conditions": [],
    "burnout_signature": "",
    "relationship_with_money": "",
    "relationship_with_recognition": "",
    "relationship_with_status": "",
    "envy_data_points": [],
    "fear_of_success": "",
    "what_i_do_when_avoiding": ""
  },
  "strengths_and_taste": {
    "unfair_advantages": [
      {
        "advantage": "",
        "origin": "",
        "limitation": "",
        "evidence": ""
      }
    ],
    "what_i_see_that_others_miss": "",
    "what_people_come_to_me_for": "",
    "assumed_common_skill": "",
    "taste_rules": [],
    "excellent_example": {
      "reference": "",
      "why": ""
    },
    "embarrassing_example": {
      "reference": "",
      "why": ""
    },
    "criticism_i_accept": ""
  },
  "credibility": {
    "credentials_that_open_doors": [],
    "credentials_that_are_decoration": [],
    "proudest_result": {
      "result": "",
      "numbers": "",
      "timeline": "",
      "unpretty_parts": ""
    },
    "paid_dearly_lessons": [],
    "public_scars": [],
    "private_scars": [],
    "what_people_get_wrong_about_my_success": "",
    "claims_i_cannot_make": []
  },
  "communication_identity": {
    "argue_when_certain": "",
    "argue_when_uncertain": "",
    "disagreement_style": "",
    "recurring_metaphors": [
      {
        "metaphor": "",
        "source": "",
        "used_for": ""
      }
    ],
    "humor_style": "",
    "profanity_policy": "",
    "emoji_policy": "",
    "slang_policy": "",
    "registers": {
      "excited": "",
      "teaching": "",
      "selling": ""
    },
    "story_opening": "",
    "argument_closing": "",
    "thinking_shape": "",
    "overused_phrases": [],
    "forbidden_phrases": [],
    "filler_words": [],
    "sentence_rhythm": "",
    "unknown_handling": ""
  },
  "creative_process": {
    "idea_sources": [],
    "pre_writing_ritual": "",
    "unpublishable_draft": "",
    "shipping_test": "",
    "what_i_edit_out": [],
    "write_to_think_or_think_to_write": "",
    "proudest_piece": {
      "reference": "",
      "why_it_worked": ""
    },
    "regretted_piece": {
      "reference": "",
      "why": ""
    },
    "refusals": []
  },
  "boundaries": {
    "forbidden_topics": [],
    "forbidden_claims": [],
    "forbidden_attributions": [],
    "client_confidentiality_rules": [],
    "regulated_constraints": [],
    "personal_life_limits": [],
    "employer_or_contract_limits": [],
    "leak_risk": ""
  },
  "contradictions": [
    {
      "tension": "",
      "side_a": "",
      "side_b": "",
      "context_where_a_shows": "",
      "context_where_b_shows": "",
      "resolved": false
    }
  ],
  "anti_profile": {
    "description": "",
    "what_i_dislike_about_them": [],
    "fair_criticism_of_me": "",
    "accusation_that_stings": ""
  },
  "direction": {
    "goal_12_months": "",
    "identity_required": "",
    "failure_definition_3_years": "",
    "stated_motive": "",
    "unspoken_motive": "",
    "what_to_give_up": "",
    "avoided_test": "",
    "waiting_for_permission_to": ""
  },
  "voice_style_card": {
    "default_register": "",
    "sentence_length_distribution": "",
    "paragraph_length": "",
    "line_break_habit": "",
    "opening_moves": [],
    "closing_moves": [],
    "punctuation_habits": "",
    "capitalization_habits": "",
    "rhetorical_devices": [],
    "question_frequency": "",
    "first_person_stance": "",
    "hedge_level": "",
    "certainty_language": [],
    "signature_phrases": [],
    "banned_phrases": [],
    "emoji_usage": "",
    "hashtag_usage": "",
    "cta_style": "",
    "story_to_lesson_ratio": "",
    "exemplar_post_ids": [],
    "anti_exemplar_ids": []
  },
  "calibration": {
    "passed_read_back": false,
    "last_calibration_date": "",
    "sentences_rejected_as_not_me": [],
    "preferred_version_notes": ""
  },
  "evidence": {
    "observed": [],
    "self_reported": [],
    "inferred": [],
    "contradictions_between_sources": []
  },
  "validation": {
    "confidence_by_section": {},
    "fields_below_medium_confidence": [],
    "next_validation_steps": []
  }
}
```

---

## Completion Checklist

- [ ] Origin story has a scene, a decision, and a cost.
- [ ] ≥3 contrarian beliefs, each with a steelman and a falsifier.
- [ ] Ranked values under pressure + one story with a real cost.
- [ ] One full decision walkthrough + one repeated-despite-failure decision + one avoided decision.
- [ ] Drivers separated into stated vs actual; one envy data point; one success fear.
- [ ] ≥3 unfair advantages with origin and limitation; one taste rule with examples.
- [ ] ≥3 stories with numbers and timeline; public/private scar boundary defined.
- [ ] Three registers described with an example each (excited / teaching / selling).
- [ ] 3 unedited voice samples + 10–20 corpus posts ingested.
- [ ] `overused_phrases`, `forbidden_phrases`, `filler_words` populated from real artifacts, not guessed.
- [ ] Boundaries list complete: topics, claims, attributions, confidentiality, legal.
- [ ] ≥3 contradictions recorded, not resolved.
- [ ] Anti-profile written in specifics, not moralizing.
- [ ] 12-month goal + failure definition + unspoken motive.
- [ ] `voice_style_card` derived from corpus, not from self-description.
- [ ] Read-back calibration passed: founder rejected ≥1 generated sentence as "not me" and explained why.

---

## Rendering Contract (how this profile enters a generation prompt)

Never inject the raw JSON. Render three blocks:

**A. Stance (≤120 tokens)**
```
Who is speaking: {current_chapter}
Identity becoming: {identity_becoming}
Contrarian spine: {contrarian_beliefs[0..2].belief}
What they refuse to say: {forbidden_phrases}, {boundaries.forbidden_topics}
```

**B. Voice card (≤200 tokens)**
```
Register: {default_register}
Sentences: {sentence_length_distribution} | Paragraphs: {paragraph_length} | Line breaks: {line_break_habit}
Openings: {opening_moves} | Closings: {closing_moves}
Rhythm: {sentence_rhythm} | Hedging: {hedge_level}
Signature phrases: {signature_phrases} | Never use: {banned_phrases}
Humor: {humor_style} | Profanity: {profanity_policy} | Emoji: {emoji_policy}
CTA style: {cta_style}
```

**C. Story bank (retrieved, not dumped)**
Retrieve the 2–3 stories whose `lesson` matches the post's purpose and ICP belief. Include numbers and the unpretty part. Never invent a story that is not in `credibility` or `origin_story`.

Token budget target: ≤ 450 tokens total, excluding retrieved stories.
