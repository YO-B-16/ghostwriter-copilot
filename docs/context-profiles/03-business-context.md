# Business Context Profile — Deep Questioning Framework & JSON Template

**Profile type:** `business_context`
**Consumed by:** claim generation, offer mention policy, proof selection, disqualification, positioning, CTA credibility.
**Source of truth:** the founder, plus contracts, pricing pages, delivery records, and client outcomes.
**Rule:** this profile exists to stop the system from making claims the business cannot support. Every number, credential, and outcome is either evidenced or absent.

---

## 0. Interview Protocol

1. **Separate the business from the personal brand.** The same person can run a company with a different voice. Ask which entity is speaking in a given post.
2. **Demand units.** "We help companies scale" is rejected. "We cut invoice reconciliation from 14 hours to 3 per week for a 90-person logistics firm" is accepted.
3. **Distinguish sold vs delivered vs repeated.** An offer that sells but is not delivered profitably is a liability, not an asset.
4. **Record the negative space.** Who the business refuses, what it will not sell, which claims are legally or contractually forbidden.
5. **Date every number.** Revenue, churn, and outcomes decay. An undated number is a future false claim.
6. **Tag evidence** as `contract`, `invoice`, `client_report`, `self_reported`, or `assumed`.

**Extraction targets:** exact offer names, prices, delivery timelines, margin logic, named competitors, client outcome numbers with dates, the founder's explanation of why the mechanism works, and the list of claims legal/contracts forbid.

---

## 1. Business Identity & Model

**Objective:** establish what the business is, how it makes money, and at what stage it operates.

**Core questions**
1. "Describe the business in one sentence a smart outsider would understand — without the word 'solutions'."
2. "What are all the ways money enters the business today? Rank them by revenue and by reliability."
3. "What is the core transaction — a project, a retainer, a product, a license, a course?"
4. "What stage is the business at: searching, stable, or scaling? What evidence tells you that?"

**Follow-up probes**
- "Which revenue stream would you keep if you could only keep one?"
- "What percentage of revenue comes from your top client? What happens if they leave?"
- "What is the business model's actual constraint — demand, delivery capacity, or cash?"
- "What do you sell that you wish you didn't?"

**Evidence required:** revenue mix with rough percentages, top-client concentration, stage evidence (headcount, churn, repeat rate).

**Red flags:** "we do a bit of everything", no revenue mix, no concentration awareness, stage claim with no evidence.

---

## 2. Offers & Value Architecture

**Objective:** map the offer ladder and the transformation each offer actually delivers.

**Core questions**
1. "List every offer with its price, duration, and what the client walks away with."
2. "For each offer, what does the client believe, know, or have at the end that they didn't at the start?"
3. "Which offer is the best economic engine, and which is the best proof engine?"
4. "What is the smallest paid commitment someone can make? What happens after it?"
5. "Which offer do you regret creating? Why does it still exist?"

**Follow-up probes**
- "What is included that clients never use? What do they always ask for that isn't included?"
- "Where does delivery break — onboarding, execution, or handover?"
- "What would you have to stop selling to deliver the best offer properly?"
- "Is the price anchored to time, outcome, or identity? Which one should it be?"

**Evidence required:** a table of offers with price, duration, deliverable, margin estimate, and the transformation in client terms.

**Red flags:** price with no margin logic, offers that overlap confusingly, no smallest commitment, no delivered-vs-sold distinction.

---

## 3. Positioning & Differentiation

**Objective:** define the category the business competes in and the mechanism that makes it different.

**Core questions**
1. "What category are you in, in the client's mind — not the category you'd like to be in?"
2. "What do you do that no one else does in exactly the same way? Name the mechanism."
3. "What industry assumption do you deliberately reject?"
4. "Who are you specifically not for, and what does serving them cost you?"
5. "What is the one-sentence argument a client repeats to a colleague about you?"

**Follow-up probes**
- "If a competitor copied your process tomorrow, what would still be hard to copy?"
- "What do clients compare you to — an agency, a hire, a tool, or nothing?"
- "What do you refuse to do that competitors do to win deals?"
- "What's the strongest criticism of your positioning, and is it fair?"

**Evidence required:** category, named mechanism, rejected assumption, exclusion list, and a client-relayed sentence.

**Red flags:** differentiation by adjective ("boutique", "premium"), no mechanism, no exclusions, positioning that any competitor could claim.

---

## 4. Proof & Results Inventory

**Objective:** build the claimable evidence base and the forbidden-claim list.

**Core questions**
1. "What are the five results you are most confident defending in public? Give numbers, dates, and context."
2. "For each, what can you legally and contractually say — client named, anonymized, or not at all?"
3. "What proof do you have that isn't a testimonial: data, before/after, delivery artifacts, third-party validation?"
4. "What claim do you make that you couldn't defend if a skeptical journalist called?"
5. "What result do clients get that you never talk about because it sounds unglamorous?"

**Follow-up probes**
- "Which numbers are measured versus estimated? Who measured them?"
- "What's the smallest true claim that is still impressive?"
- "What would you need to collect to make your best claim provable next quarter?"
- "Which testimonial is real but misleading out of context?"

**Evidence required:** ≥5 results with number, date, context, and a `claim_permission` field (named / anonymized / internal only / forbidden).

**Red flags:** round numbers with no source, results with no dates, testimonials that cannot be substantiated, claims that violate confidentiality.

---

## 5. Customers & Revenue Reality

**Objective:** understand who actually pays, how they behave, and where the business is fragile.

**Core questions**
1. "Who are your top five clients by revenue? What do they have in common?"
2. "Who churned in the last year, and what did they say on the way out?"
3. "How long is the sales cycle, and what stage kills the most deals?"
4. "What is the repeat or referral rate? What drives it?"
5. "Which client type is most profitable after accounting for delivery effort?"

**Follow-up probes**
- "What do clients ask for that you don't sell, and why do they ask?"
- "What's the most common reason a deal stalls — price, timing, authority, or belief?"
- "Where do clients come from, specifically? Which channel produces the ones who stay?"
- "What would a 20% price increase do to demand and to delivery?"

**Evidence required:** concentration, churn reasons, cycle length, win/loss pattern, profitability by segment.

**Red flags:** "all our clients are happy", no churn data, no idea where clients originate, revenue per client confused with profit.

---

## 6. Operations & Delivery Constraints

**Objective:** expose the capacity limits that make certain promises impossible.

**Core questions**
1. "Who does the work, and what happens when two clients need the same person at once?"
2. "What is the maximum number of clients you can serve at current quality? What breaks first?"
3. "Which part of delivery is not documented and lives only in someone's head?"
4. "What would have to be true to double revenue without doubling headcount?"
5. "What are you deliberately choosing not to fix, and why?"

**Follow-up probes**
- "Where does quality degrade first when you're busy?"
- "What is your onboarding bottleneck?"
- "What would a bad month look like operationally?"
- "Which constraint is strategic and which is accidental?"

**Evidence required:** capacity number, first failure point, documented vs undocumented work, one deliberate constraint.

**Red flags:** "we can scale infinitely", no capacity number, no failure mode, constraints framed only as resource shortages.

---

## 7. Economics & Risk

**Objective:** understand the financial logic well enough not to promise impossible outcomes.

**Core questions**
1. "What is a healthy project margin, and what erodes it?"
2. "What is your fixed cost base, and how many months of runway does it buy?"
3. "Which offer has the best cash conversion — paid upfront, milestone, or retainer?"
4. "What is the biggest financial risk: concentration, seasonality, currency, or delivery overrun?"
5. "What would make the business unprofitable at current pricing?"

**Follow-up probes**
- "Where do you underprice and then resent the work?"
- "What's the true cost of acquiring a client, including your time?"
- "What would you cut first in a downturn?"
- "Which number keeps you up at night?"

**Evidence required:** margin band, runway in months, cash-conversion model, top financial risk.

**Red flags:** no margin awareness, no runway figure, pricing with no cost basis, growth claims with no unit economics.

---

## 8. Competition & Alternatives

**Objective:** know what the buyer compares the business to, including doing nothing.

**Core questions**
1. "Name three competitors and the one sentence they use to sell."
2. "What do they do better than you? Be specific."
3. "Why do clients choose them over you, and why do they come back?"
4. "What is the 'do nothing' alternative, and what does it cost the client?"
5. "Which competitor's marketing do you quietly admire, and what would you never copy?"

**Follow-up probes**
- "Where are you losing deals you should win?"
- "What category leader defines the buyer's expectations?"
- "What do competitors claim that you know is false?"
- "What would happen if the cheapest competitor doubled down on your niche?"

**Evidence required:** ≥3 named competitors, their angle, the founder's counter, and the do-nothing cost.

**Red flags:** "we have no competition", no named alternatives, no do-nothing analysis, dismissing competitors without a reason.

---

## 9. Strategy, Bets & Goals

**Objective:** connect today's content to where the business is going.

**Core questions**
1. "What are the three bets you are making in the next 12 months? What has to be true for each?"
2. "Which bet would you abandon first if it underperformed?"
3. "What leading indicator tells you a bet is working before revenue does?"
4. "What are you deliberately not doing this year, even though it could work?"
5. "What does success look like in 3 years, in numbers and in identity?"

**Follow-up probes**
- "What would make you change strategy?"
- "Which goal is for the business and which is for your ego?"
- "What's the smallest experiment that would falsify your main bet?"
- "What are you funded to do versus what you want to do?"

**Evidence required:** 3 bets with assumptions, one leading indicator per bet, an explicit non-goal, a 3-year target.

**Red flags:** vision without bets, goals with no indicators, no non-goals, strategy that is actually a wish list.

---

## 10. Risk, Compliance & Reputation

**Objective:** encode hard constraints the content must never violate.

**Core questions**
1. "What claims are legally or contractually forbidden — results, guarantees, regulated advice?"
2. "Which clients must never be named, and what identifies them indirectly?"
3. "What would a competitor or a bad-faith reader use against you?"
4. "What topics trigger disproportionate backlash in your market?"
5. "What would you be embarrassed to see quoted out of context?"

**Follow-up probes**
- "What is your policy on naming clients and sharing numbers?"
- "What disclaimers are non-negotiable?"
- "What happens if a client recognizes themselves in an anonymized story?"
- "Which claim is true but irresponsible to make publicly?"

**Evidence required:** forbidden claims, confidentiality rules, indirect identifiers, sensitive topics, disclaimer requirements.

**Red flags:** "we can say anything", no confidentiality policy, no regulated-claim awareness, no indirect-identifier analysis.

---

## 11. Content Implications (derived)

- `mentionable_offers`: which offers can be referenced at each awareness level.
- `proof_bank`: result → permission → best context to use it.
- `claim_forbidden`: never generate these, regardless of instruction.
- `positioning_angles`: mechanism, rejected assumption, exclusion.
- `topics_to_own` and `topics_to_avoid`.

---

## JSON Template

```json
{
  "profile_type": "business_context",
  "schema_version": "1.0.0",
  "metadata": {
    "business_name": "",
    "founder_name": "",
    "website_url": "",
    "profile_version": "",
    "last_updated": "",
    "overall_confidence": "low",
    "open_questions": []
  },
  "identity": {
    "one_sentence_description": "",
    "industry": "",
    "business_model": "",
    "stage": "searching",
    "entity_type": "",
    "founded": "",
    "revenue_streams": [
      {
        "name": "",
        "share_of_revenue": "",
        "reliability": "",
        "notes": ""
      }
    ],
    "top_client_concentration": "",
    "what_the_business_is_not": []
  },
  "offers": {
    "ladder": [
      {
        "name": "",
        "price": "",
        "duration": "",
        "deliverable": "",
        "transformation": "",
        "margin_band": "",
        "role": "economic_engine",
        "included_but_unused": [],
        "delivery_bottleneck": ""
      }
    ],
    "smallest_paid_commitment": "",
    "next_step_after_commitment": "",
    "offer_we_regret": "",
    "legacy_offers": []
  },
  "positioning": {
    "category_the_client_uses": "",
    "category_we_want": "",
    "unique_mechanism": "",
    "why_it_works": "",
    "rejected_assumptions": [],
    "exclusions": [],
    "client_relayed_sentence": "",
    "hard_to_copy_asset": "",
    "strongest_criticism": ""
  },
  "proof": {
    "results": [
      {
        "result": "",
        "number": "",
        "date": "",
        "context": "",
        "measured_by": "",
        "claim_permission": "anonymized"
      }
    ],
    "non_testimonial_proof": [],
    "claims_that_cannot_be_defended": [],
    "underrated_results": [],
    "data_gaps_to_close": []
  },
  "customers": {
    "top_clients": [],
    "common_traits": "",
    "churn_reasons": [],
    "sales_cycle": "",
    "stage_that_kills_deals": "",
    "repeat_or_referral_rate": "",
    "most_profitable_segment": "",
    "acquisition_channels": [],
    "price_sensitivity": ""
  },
  "operations": {
    "team_structure": {
      "leadership": [],
      "delivery": [],
      "growth": [],
      "ops": []
    },
    "max_clients_at_quality": "",
    "first_failure_point": "",
    "undocumented_work": [],
    "onboarding_bottleneck": "",
    "deliberate_constraints": [],
    "double_revenue_requirements": []
  },
  "economics": {
    "healthy_margin": "",
    "margin_eroders": [],
    "fixed_costs": "",
    "runway_months": "",
    "cash_conversion_model": "",
    "biggest_financial_risk": "",
    "unprofitable_at": "",
    "cac_including_time": ""
  },
  "competition": {
    "competitors": [
      {
        "name": "",
        "their_angle": "",
        "better_at": "",
        "why_clients_choose_them": "",
        "why_clients_return": ""
      }
    ],
    "do_nothing_alternative": "",
    "cost_of_doing_nothing": "",
    "admired_marketing": "",
    "never_copy": [],
    "category_leader": ""
  },
  "strategy": {
    "bets": [
      {
        "bet": "",
        "assumption": "",
        "leading_indicator": "",
        "abandon_if": ""
      }
    ],
    "non_goals": [],
    "three_year_target": "",
    "strategy_change_triggers": [],
    "ego_vs_business_goals": ""
  },
  "risks": {
    "forbidden_claims": [],
    "regulated_advice": [],
    "confidential_clients": [],
    "indirect_identifiers": [],
    "sensitive_topics": [],
    "required_disclaimers": [],
    "reputation_risks": []
  },
  "content_implications": {
    "mentionable_offers_by_awareness": [],
    "proof_bank": [],
    "positioning_angles": [],
    "topics_to_own": [],
    "topics_to_avoid": []
  },
  "evidence": {
    "observed": [],
    "self_reported": [],
    "inferred": [],
    "assumed": []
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

- [ ] Revenue mix with rough shares and concentration.
- [ ] Every offer has price, margin band, deliverable, and transformation.
- [ ] A named mechanism, not an adjective.
- [ ] Exclusion list with a cost.
- [ ] ≥5 results with number, date, context, and claim permission.
- [ ] Churn reasons and the stage that kills deals.
- [ ] Capacity number and first failure point.
- [ ] Margin band and runway in months.
- [ ] ≥3 competitors plus the do-nothing alternative.
- [ ] 3 bets with assumptions and leading indicators.
- [ ] Forbidden claims and confidentiality rules written down.
- [ ] Every undated number flagged in `open_questions`.

---

## Rendering Contract (≤ 300 tokens)

```
Business: {identity.one_sentence_description}
Model: {identity.business_model} | Stage: {identity.stage}
Mechanism: {positioning.unique_mechanism} because {positioning.why_it_works}
Excluded: {positioning.exclusions}
Proof available: {proof.results[0..2] with permission}
Offers mentionable for this purpose: {content_implications.mentionable_offers_by_awareness}
Forbidden: {risks.forbidden_claims}, {risks.confidential_clients}
```

Anything not in this brief cannot be asserted in a generated post.
