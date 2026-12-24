import "dotenv/config";
import { closeDb } from "@/db/client";
import {
  activateProfile,
  getProfile,
  saveProfile,
} from "@/lib/profiles/service";
import type { ProfileType } from "@/lib/schemas/profiles";
import { getOrCreateIdentity, setActiveIdentity } from "@/lib/identity/service";

/**
 * Demo dataset for a hypothetical founder. It exists so the pipeline can be
 * built and evaluated before a real client is onboarded. Replace it through
 * the interview flow; do not treat it as real evidence.
 */

const BUSINESS_CONTEXT = {
  profile_type: "business_context",
  schema_version: "1.0.0",
  metadata: {
    business_name: "Northline Systems",
    founder_name: "Daniel Okafor",
    website_url: "https://northline.example",
    profile_version: "1.0.0",
    last_updated: "2026-11-30",
    overall_confidence: "medium",
    open_questions: [
      "Exact gross margin by offer is estimated, not measured from accounting.",
      "Churn rate is inferred from CRM notes rather than tracked systematically.",
    ],
    seeded: true,
  },
  identity: {
    one_sentence_description:
      "Northline Systems fixes the manual handoffs between operations tools for 50–300 person B2B companies, then automates what remains.",
    industry: "Operations consulting and workflow automation",
    business_model: "Project-based consulting with a recurring support retainer",
    stage: "stable",
    entity_type: "Limited company",
    founded: "2021",
    revenue_streams: [
      {
        name: "Build sprints",
        share_of_revenue: "~65%",
        reliability: "Lumpy, 4–8 weeks apart",
        notes: "Highest revenue, highest delivery risk",
      },
      {
        name: "Support retainers",
        share_of_revenue: "~25%",
        reliability: "Predictable monthly",
        notes: "Low effort, high margin, capped at 6 clients",
      },
      {
        name: "Operations audits",
        share_of_revenue: "~10%",
        reliability: "Consistent inbound",
        notes: "Main entry point and qualification step",
      },
    ],
    top_client_concentration: "Top client is ~22% of annual revenue",
    what_the_business_is_not: [
      "Not a staffing agency",
      "Not a no-code tool reseller",
      "Not a managed IT provider",
      "Not a strategy deck factory",
    ],
  },
  offers: {
    ladder: [
      {
        name: "Operations Audit",
        price: "£3,500 fixed",
        duration: "2 weeks",
        deliverable:
          "A map of every manual handoff, a costed bottleneck list, and a sequenced automation plan",
        transformation:
          "The ops director stops guessing where the time goes and gets a defensible priority order",
        margin_band: "~70%",
        role: "qualification",
        included_but_unused: ["The tooling comparison appendix"],
        delivery_bottleneck: "Getting access to real process data in week one",
      },
      {
        name: "Build Sprint",
        price: "£14,000 fixed",
        duration: "6–8 weeks",
        deliverable:
          "Three to five automations shipped, documented, and handed over with a runbook",
        transformation:
          "The team removes 20–40 hours of manual work per week without adding headcount",
        margin_band: "~45%",
        role: "economic_engine",
        included_but_unused: ["The optional dashboard"],
        delivery_bottleneck: "Client-side access approvals and internal IT review",
      },
      {
        name: "Operations Retainer",
        price: "£2,500/month",
        duration: "6-month minimum",
        deliverable:
          "Ongoing automation maintenance, a monthly bottleneck review, and priority support",
        transformation:
          "Automations keep working as the business changes, instead of decaying quietly",
        margin_band: "~65%",
        role: "recurring_revenue",
        included_but_unused: ["Quarterly training sessions"],
        delivery_bottleneck: "Founder attention, capped at six clients",
      },
    ],
    smallest_paid_commitment: "The £3,500 Operations Audit",
    next_step_after_commitment:
      "Audit findings review, then a Build Sprint proposal scoped to the top two bottlenecks",
    offer_we_regret:
      "A £1,200 one-off automation build. It attracted buyers who wanted cheap labour, not operational change.",
    legacy_offers: ["Hourly consulting, discontinued in 2023"],
  },
  positioning: {
    category_the_client_uses: "Operations consultant or automation agency",
    category_we_want: "Operations systems partner",
    unique_mechanism:
      "Map the handoff before automating it, and price the audit separately so the diagnosis is never free",
    why_it_works:
      "Most failed automation projects automate a process that should have been removed. Paying for the diagnosis forces the client to confront the process before anyone buys a tool.",
    rejected_assumptions: [
      "That more tools mean more leverage",
      "That automation should start with the loudest complaint",
      "That a consultant should also be the implementer on day one",
    ],
    exclusions: [
      "Companies under 30 people",
      "Companies with no dedicated operations owner",
      "Buyers who want a tool recommendation without process access",
    ],
    client_relayed_sentence:
      "They found the handoff nobody owned before they sold us anything.",
    hard_to_copy_asset:
      "A library of 40 mapped operations processes across logistics, SaaS, and professional services",
    strongest_criticism:
      "The audit fee filters out small companies that could benefit most, which is a real trade-off, not a marketing line.",
  },
  proof: {
    results: [
      {
        result: "Invoice reconciliation time reduced",
        number: "14 hours/week to 3 hours/week",
        date: "2025-09",
        context: "90-person logistics firm, two finance staff",
        measured_by: "Client time logs, before and after",
        claim_permission: "anonymized",
      },
      {
        result: "Handoff errors reduced",
        number: "31% fewer order-entry errors",
        date: "2025-04",
        context: "B2B SaaS company, 140 people",
        measured_by: "Client's QA log",
        claim_permission: "anonymized",
      },
      {
        result: "Build sprint delivery",
        number: "17 sprints delivered, 15 within the original scope",
        date: "2026-10",
        context: "All clients to date",
        measured_by: "Internal project records",
        claim_permission: "named",
      },
    ],
    non_testimonial_proof: [
      "Before/after process maps with client permission",
      "Delivery runbooks handed to clients",
      "A public teardown of an anonymized workflow",
    ],
    claims_that_cannot_be_defended: [
      "Any guarantee of headcount reduction",
      "Any claim of ROI within a fixed period",
      "Any comparison to a named competitor's results",
    ],
    underrated_results: [
      "Fewer internal escalations, which clients rarely mention but always feel",
    ],
    data_gaps_to_close: [
      "No measured churn rate",
      "No consistent time-to-value metric across sprints",
    ],
  },
  customers: {
    top_clients: [
      "A 90-person logistics firm",
      "A 140-person B2B SaaS company",
      "A 60-person professional services firm",
    ],
    common_traits:
      "A named operations owner, at least three disconnected tools, and a founder who has stopped trusting the ops dashboard",
    churn_reasons: [
      "Internal ops lead left and the mandate disappeared",
      "Automations delivered but nobody was trained to maintain them",
    ],
    sales_cycle: "3–5 weeks from first call to signed audit",
    stage_that_kills_deals: "The internal IT/security review after the proposal",
    repeat_or_referral_rate: "~40% of audits convert to a sprint; ~25% of sprints convert to retainer",
    most_profitable_segment: "60–150 person professional services firms",
    acquisition_channels: [
      "LinkedIn posts",
      "Referrals from existing clients",
      "One industry newsletter sponsorship",
    ],
    price_sensitivity: "Low on the audit, high on the sprint; the audit price is never negotiated",
  },
  operations: {
    team_structure: {
      leadership: ["Daniel Okafor"],
      delivery: ["One senior automation engineer", "One contract analyst"],
      growth: [],
      ops: ["Fractional finance support"],
    },
    max_clients_at_quality: "Three concurrent build sprints",
    first_failure_point: "Client access approvals delay week one and compress delivery",
    undocumented_work: [
      "The handoff scoring rubric used during audits",
      "Daniel's client qualification instinct",
    ],
    onboarding_bottleneck: "Getting read access to the client's actual tools",
    deliberate_constraints: [
      "No more than six retainer clients",
      "No subcontracting of client-facing work",
    ],
    double_revenue_requirements: [
      "A second senior engineer",
      "A repeatable audit template",
      "A delivery lead who is not the founder",
    ],
  },
  economics: {
    healthy_margin: "45–65% depending on offer",
    margin_eroders: [
      "Scope creep in build sprints",
      "Unbilled discovery calls",
      "Client-side delays that extend the project calendar",
    ],
    fixed_costs: "~£4,200/month including contractors and software",
    runway_months: "9 months at current cost base",
    cash_conversion_model: "50% on signature, 50% on delivery; retainers monthly in advance",
    biggest_financial_risk: "Client concentration in the top account",
    unprofitable_at: "Any sprint that runs past nine weeks without a change order",
    cac_including_time: "~£900 and 6 hours of founder time per signed audit",
  },
  competition: {
    competitors: [
      {
        name: "Regional automation agencies",
        their_angle: "We build faster and cheaper",
        better_at: "Speed of implementation and tool breadth",
        why_clients_choose_them: "Lower upfront price",
        why_clients_return: "The automation breaks when the process changes",
      },
      {
        name: "Internal hire",
        their_angle: "Why pay a consultant when we can hire an ops engineer?",
        better_at: "Context and long-term ownership",
        why_clients_choose_them: "Control and perceived cost",
        why_clients_return: "Hiring takes months and the backlog keeps growing",
      },
    ],
    do_nothing_alternative: "Keep the manual process and absorb the overtime",
    cost_of_doing_nothing: "20–40 hours of skilled time per week, plus error rework",
    admired_marketing:
      "A competitor's teardown series: specific, numbered, and honest about failure",
    never_copy: ["Fear-based ROI claims", "Fake urgency around capacity"],
    category_leader: "The big consultancies, which set the buyer's expectation of a formal diagnostic",
  },
  strategy: {
    bets: [
      {
        bet: "Productize the audit into a fixed-scope, fixed-price diagnostic",
        assumption: "Buyers will pay for diagnosis before implementation",
        leading_indicator: "Audit-to-sprint conversion above 35%",
        abandon_if: "Conversion stays below 20% for two quarters",
      },
      {
        bet: "Build a retainer base of six operations teams",
        assumption: "Clients will pay for maintenance, not just builds",
        leading_indicator: "Retainer churn below one client per year",
        abandon_if: "Two retainers churn in the same quarter",
      },
    ],
    non_goals: [
      "Selling software licences",
      "Building a large agency",
      "Serving enterprise accounts over 500 people",
    ],
    three_year_target:
      "£1.2M annual revenue with six retainers, two delivery leads, and a published operations playbook",
    strategy_change_triggers: [
      "Two consecutive quarters of declining audit conversion",
      "A competitor productizing the same diagnostic at half the price",
    ],
    ego_vs_business_goals:
      "The desire to be seen as a thought leader is ego; the retainer base is the business.",
  },
  risks: {
    forbidden_claims: [
      "Guaranteed headcount reduction",
      "Specific ROI timelines",
      "Any claim about a client without written permission",
    ],
    regulated_advice: ["Nothing in financial or legal advice; avoid implying compliance outcomes"],
    confidential_clients: [
      "A logistics client that forbids public naming",
      "A SaaS client under a press embargo until 2027",
    ],
    indirect_identifiers: [
      "Sector plus headcount plus city can identify a client",
      "Naming a specific tool plus a sector often identifies the company",
    ],
    sensitive_topics: ["Layoffs", "Political donations", "Client disputes"],
    required_disclaimers: ["Anonymized examples must be labelled as anonymized"],
    reputation_risks: [
      "Overselling automation and then delivering a tool that decays",
      "Criticizing a client's team in public",
    ],
  },
  content_implications: {
    mentionable_offers_by_awareness: [
      { awareness: "unaware", offers: [] },
      { awareness: "problem_aware", offers: ["Operations Audit"] },
      { awareness: "solution_aware", offers: ["Operations Audit", "Build Sprint"] },
      { awareness: "product_aware", offers: ["Build Sprint", "Operations Retainer"] },
      { awareness: "most_aware", offers: ["Operations Retainer"] },
    ],
    proof_bank: [
      { proof: "14h to 3h invoice reconciliation", permission: "anonymized" },
      { proof: "31% fewer order-entry errors", permission: "anonymized" },
      { proof: "17 sprints, 15 in scope", permission: "named" },
    ],
    positioning_angles: [
      "Map before you automate",
      "The handoff nobody owns",
      "Automation decays without maintenance",
    ],
    topics_to_own: [
      "Operations handoffs",
      "Process debt",
      "Automation maintenance",
      "Audit-before-build",
    ],
    topics_to_avoid: [
      "Generic AI hype",
      "Tool comparisons",
      "Political commentary",
      "Client-specific numbers without permission",
    ],
  },
  evidence: {
    observed: ["Project records", "Client time logs", "Delivery runbooks"],
    self_reported: ["Margin estimates", "Churn inference"],
    inferred: ["CAC including founder time"],
    assumed: ["Category framing"],
  },
  validation: {
    confidence_by_section: {
      identity: "high",
      offers: "high",
      positioning: "high",
      proof: "medium",
      customers: "medium",
      operations: "high",
      economics: "low",
      competition: "medium",
      strategy: "medium",
      risks: "high",
      content_implications: "high",
    },
    fields_below_medium_confidence: [
      "economics.healthy_margin",
      "economics.cac_including_time",
      "customers.repeat_or_referral_rate",
    ],
    next_validation_steps: [
      "Pull margin by offer from accounting",
      "Instrument referral source in the CRM",
    ],
  },
};

const BRAND_VOICE = {
  profile_type: "brand_voice",
  schema_version: "1.0.0",
  metadata: {
    brand_name: "Northline Systems",
    profile_version: "1.0.0",
    last_updated: "2026-11-30",
    overall_confidence: "high",
    open_questions: ["Whether the dry humour survives on X as well as LinkedIn"],
    seeded: true,
  },
  relationship: {
    position: "trusted_advisor",
    reader_state_shift:
      "From 'our operations are a mess and I don't know where to start' to 'I know which handoff to fix first'",
    authority_claimed: ["Process diagnosis", "Delivery track record"],
    authority_refused: ["AI futurism", "Tool evangelism"],
    distance: "beside",
    reader_self_image_after:
      "A competent operator who now has a defensible priority order",
    default_reference_goal: "The person to call when operations stop scaling",
    what_the_brand_never_asks: ["Blind trust", "A tool purchase", "Agreement on AI politics"],
  },
  stance: {
    beliefs_to_validate: [
      "Manual work is a symptom, not the problem",
      "A process nobody owns will always break",
    ],
    beliefs_to_challenge: [
      "That automation should start with the loudest complaint",
      "That more tools mean more leverage",
    ],
    costly_stances: [
      "Refusing to sell automation without an audit, which loses small deals",
    ],
    refused_truths: [
      "Claiming headcount reduction when the work is usually redeployed",
    ],
    anti_worldview:
      "The AI-maximalist view that every process should be automated immediately with the newest tool",
    signature_belief: "Map the handoff before you automate it.",
  },
  registers: {
    teaching: {
      artifact:
        "Walk through the handoff map before showing the fix; one idea per post.",
      notes: "Patient, concrete, uses a worked example",
    },
    selling: {
      artifact:
        "States the outcome, the scope, and who it is not for, then one CTA.",
      notes: "Shorter, more direct, no hype, no urgency tricks",
    },
    disagreeing: {
      artifact:
        "Concedes the reasonable part first, then names the specific disagreement.",
      notes: "Never personal, never sarcastic",
    },
    apologising: {
      artifact:
        "Names the failure plainly, states what changed, no elaborate excuse.",
      notes: "Short and unemotional",
    },
    celebrating: {
      artifact:
        "Credits the client team and gives the number, not the founder.",
      notes: "Understated, specific",
    },
    invariants_across_all: [
      "Short sentences",
      "No emojis",
      "One concrete example",
      "No superlatives",
    ],
    worst_register: "Celebrating; tends to sound flat",
  },
  language: {
    tone: ["plain-spoken", "dry", "evidence-first"],
    style_descriptors: ["concrete", "unhurried", "allergic to hype"],
    signature_phrases: [
      "the boring part",
      "that's the whole job",
      "measure it or it didn't happen",
      "map it before you automate it",
      "a process nobody owns",
      "the handoff is the product",
    ],
    banned_phrases: [
      "game-changer",
      "revolutionary",
      "unlock your potential",
      "10x",
      "crushing it",
      "AI-powered",
      "seamless",
      "synergy",
    ],
    overused_phrases: ["the boring part"],
    jargon_policy: "Use the client's operational vocabulary; translate tool jargon on first use",
    reading_level: "Grade 9–10",
    sentence_length_distribution: "Mostly 6–14 words; occasional 20-word sentence for contrast",
    paragraph_length: "1–3 sentences",
    contractions: "Yes, consistently",
    fragments: "Occasional, for emphasis",
    punctuation_habits: ["Full stops over commas", "Rare em dashes", "No exclamation marks"],
    metaphor_families: [
      "Plumbing and water pressure",
      "Roads and junctions",
      "Maintenance and decay",
    ],
    opening_patterns: [
      "A specific observed detail",
      "A number with a date",
      "A sentence someone said in a meeting",
    ],
    closing_patterns: [
      "A one-line implication",
      "A question the reader can answer from experience",
    ],
    first_person_policy: "First person singular for judgment; 'we' for delivery",
  },
  rhetoric: {
    argument_order: "Concrete observation, then the general claim, then the implication",
    proof_hierarchy: [
      "Client before/after with a number",
      "Delivery artifact",
      "Founder's own operational experience",
      "Analogy",
    ],
    contrast_usage: "Contrasts 'what most teams do' with 'what actually holds'",
    concession_usage: "Concedes the reasonable version of the opposing view before disagreeing",
    reframing_usage: "Reframes the problem from tool choice to ownership",
    story_vs_number: "Number first, story to explain it",
    certainty_level: "High on process, low on predictions",
    hedging_policy: "Hedge forecasts, never hedge diagnosis",
    allowed_devices: ["Specific numbers", "Before/after", "Named failure modes", "Dry understatement"],
    forbidden_tactics: ["Fake scarcity", "Fear appeals", "Manufactured urgency", "Vague social proof"],
    disagreement_protocol:
      "Name the shared goal, state the disagreement in one sentence, give the evidence, stop",
  },
  formatting: {
    first_line_rule: "One sentence, under 12 words, containing a concrete noun",
    line_break_style: "Blank line between short paragraphs",
    list_style: "Numbers only when order matters; otherwise prose",
    emphasis_style: "No bold, no caps for emphasis",
    emoji_policy: "None",
    hashtag_policy: "None on LinkedIn; at most one on X",
    link_policy: "No link in attract posts; one link in convert posts",
    signoff_pattern: "No sign-off",
    length_by_channel: {
      linkedin: "120–220 words",
      x: "Single post under 280 characters, or a 4–6 post thread",
      long_form: "800–1,500 words",
    },
    formatting_guidelines: {
      headlines: "Sentence case, no clickbait",
      subheadings: "Only in long form",
      bullets: "Sparingly",
      emphasis: "None",
      line_spacing: "Single blank line",
    },
    formatting_refusals: ["Emoji bullets", "Hashtag walls", "Bold text inside posts"],
  },
  boundaries: {
    anti_voice_description:
      "A confident futurist with a tool affiliate link, using 'unlock' and 'leverage' in every sentence",
    anti_voice_sample:
      "Unlock 10x efficiency with AI-powered workflows that seamlessly revolutionise your operations 🚀",
    forbidden_tones: ["Hype", "Sarcasm", "Preaching", "Victimhood"],
    forbidden_topics: ["Politics", "Layoffs at named companies", "Competitor attacks"],
    forbidden_humor: ["Jokes about client incompetence", "Jokes about employees being replaced"],
    trust_breakers: [
      "Inventing a statistic",
      "Naming a client without permission",
      "Promising headcount reduction",
    ],
    parody_exaggeration:
      "A consultant who says 'automate everything' and sells a course about it",
  },
  references: {
    admired: [
      { name: "Basecamp's writing", why: "Plain language and specific claims" },
      { name: "Stratechery", why: "Argument-first structure" },
      { name: "A local logistics operator's blog", why: "Unpolished but concrete" },
    ],
    effective_but_never_imitated: [
      { name: "Growth-hack influencers", why: "Effective reach, wrong trust model" },
      { name: "Big consultancy whitepapers", why: "Authoritative but unreadable" },
    ],
    closest_to_target: "A senior operator explaining a failure to a peer",
    target_piece: "A post that made three ops directors describe their own handoff problem",
    embarrassing_piece: "An early post listing '5 AI tools to transform your business'",
  },
  consistency: {
    invariants: [
      "Concrete example in every post",
      "No superlatives",
      "Client credited before the founder",
    ],
    evolution_notes:
      "Moved from tool commentary to process diagnosis after 2024; the voice got shorter and less certain about technology",
    other_writers: ["One contract analyst drafting case studies"],
    consistency_mechanism: "A one-page voice card and a review pass before publishing",
    drift_definition:
      "Drift looks like longer sentences, more adjectives, and a claim without a number",
    onboarding_reference: "The voice card plus five exemplar posts",
  },
  qa_rubric: {
    dimensions: [
      "reader_relationship",
      "sentence_rhythm",
      "lexical_fidelity",
      "argument_shape",
      "register_fit",
      "formatting_fit",
      "anti_voice_distance",
    ],
    pass_rule: "average >= 4 and no dimension below 3",
    calibration_rejections: [
      "'Unlock your operational potential' rejected as not us",
      "'We leverage cutting-edge automation' rejected as not us",
    ],
  },
  content_implications: {
    voice_card:
      "Short sentences. One concrete example. No emojis, no superlatives, no hype. Concede before disagreeing. Numbers with dates.",
    register_map: {
      attract: "teaching",
      nurture: "teaching with a case",
      convert: "selling",
    },
    banned_list: [
      "game-changer",
      "revolutionary",
      "10x",
      "seamless",
      "AI-powered",
      "unlock",
    ],
    exemplar_ids: ["post-handoff-nobody-owns", "post-maintenance-decay", "post-audit-before-build"],
    personal_vs_brand_precedence: "personal_wins_for_founder_posts",
  },
  evidence: {
    artifacts: ["Published LinkedIn archive", "Website copy", "Two case studies"],
    self_reported: ["Tone description"],
    inferred: ["Reading level"],
  },
  validation: {
    confidence_by_section: {
      relationship: "high",
      stance: "high",
      registers: "medium",
      language: "high",
      rhetoric: "high",
      formatting: "high",
      boundaries: "high",
      references: "medium",
      consistency: "medium",
      qa_rubric: "medium",
      content_implications: "high",
    },
    fields_below_medium_confidence: ["registers.celebrating", "references.target_piece"],
    next_validation_steps: [
      "Test the celebratory register on a real client result",
      "Confirm the reading level against three published posts",
    ],
  },
};

const PERSONAL_PROFILE = {
  profile_type: "personal_profile",
  schema_version: "1.0.0",
  metadata: {
    subject_name: "Daniel Okafor",
    profile_version: "1.0.0",
    last_updated: "2026-11-30",
    overall_confidence: "high",
    open_questions: ["Whether the dry humour lands with enterprise buyers"],
    seeded: true,
  },
  identity: {
    full_name: "Daniel Okafor",
    public_roles: ["Founder, Northline Systems", "Operations consultant"],
    rejected_labels: ["AI guru", "Thought leader", "Growth hacker"],
    private_self_description:
      "A former ops lead who got tired of watching good teams drown in handoffs",
    origin_story: {
      summary:
        "Spent seven years running operations at a logistics SaaS, watched a £400k automation programme fail because nobody mapped the process first, then left to do the mapping properly.",
      formative_moments: [
        {
          moment: "The automation programme was cancelled after 11 months",
          period: "2019",
          what_changed: "Stopped believing tool selection was the hard part",
          cost: "A year of internal credibility",
          source: "Interview",
        },
      ],
      the_turn: "Quit a stable ops director role in 2021 with two clients and no product",
      what_is_usually_left_out: "The first 18 months were mostly unpaid discovery calls",
    },
    current_chapter: "Building a retainer base instead of chasing bigger projects",
    identity_becoming: "The operator other operators call before they buy software",
    known_for: ["Operations teardowns", "Audit-before-build"],
    want_to_be_known_for: ["The person who made process debt a board-level conversation"],
    pretending_not_to_want: ["To be quoted by a big consultancy"],
  },
  worldview: {
    contrarian_beliefs: [
      {
        belief: "Most automation projects fail before the first line of code",
        why_others_disagree: "The market sells implementation speed",
        evidence: "Three failed programmes observed, two cancelled builds",
        cost_of_holding_it: "Loses buyers who want a quick build",
        story_of_acting_on_it: "Refused a £30k build until the client paid for an audit",
        steelman_of_opposition: "Speed matters, and a perfect map can become paralysis",
        what_would_change_my_mind: "Evidence that mapping delays delivery without improving outcomes",
      },
      {
        belief: "Maintenance is the real product, not the build",
        why_others_disagree: "Builds are easier to sell and price",
        evidence: "Six of nine builds needed intervention within a year",
        cost_of_holding_it: "Lower initial revenue",
        story_of_acting_on_it: "Added a retainer requirement to every sprint",
        steelman_of_opposition: "Clients should own their systems, not rent them",
        what_would_change_my_mind: "Clients consistently maintaining systems without help",
      },
    ],
    abandoned_beliefs: ["That the best tool wins"],
    beliefs_about_success: ["Success is a boring system that survives a bad month"],
    beliefs_about_money: ["Margin buys the freedom to say no"],
    beliefs_about_work: ["The work should be legible to the person doing it next"],
    unwilling_to_believe: ["That AI will make operational judgment obsolete"],
    intellectual_influences: ["Systems thinking", "Toyota production literature", "Basecamp"],
    public_vs_private_doubt: "Publicly confident about process; privately unsure about scaling past six retainers",
  },
  values: {
    ranked_under_pressure: [
      { value: "Honesty about what we don't know", rank: 1 },
      { value: "Craft", rank: 2 },
      { value: "Client outcomes", rank: 3 },
      { value: "Reputation", rank: 4 },
      { value: "Revenue", rank: 5 },
    ],
    non_negotiables: ["No invented numbers", "No naming clients without permission"],
    lines_not_crossed: ["Selling automation to a company that should remove the process"],
    story_of_cost: "Walked away from a £30k build that would have needed a process nobody owned",
    what_i_judge_others_for: ["Confusing activity with progress"],
    what_i_forgive_easily: ["Bluntness", "Messy drafts"],
    would_quit_condition: "If the business required lying about results to keep selling",
    values_i_claim_but_break: ["Patience; I rush documentation when a sprint runs late"],
    unwilling_to_sell: ["Guaranteed headcount reduction"],
  },
  decision_architecture: {
    core_heuristics: [
      "If I can't explain it on one page, I don't understand it",
      "If nobody owns it, it will break",
      "Price the diagnosis separately",
    ],
    instinct_triggers: ["A client describing a 'quick fix'"],
    data_i_trust: ["Time logs", "Error counts", "Delivery records"],
    data_i_ignore: ["Vendor benchmarks", "Industry averages"],
    regret_pattern: "Waiting too long to fire a bad client",
    reversible_vs_irreversible: "Treats hiring as irreversible and pricing as reversible",
    decision_under_pressure: "Cuts scope, keeps the promise",
    decision_with_time: "Talks to three operators before committing",
    most_consequential_decision: {
      context: "Leaving a stable ops director role",
      options_considered: ["Stay and consult on the side", "Join another company", "Go full-time"],
      what_i_ignored: "The stability of the salary",
      what_felt_right: "Two clients already asking for help",
      outcome: "Two years of uneven revenue, then a stable retainer base",
      would_repeat: true,
    },
    decision_avoided_now: "Hiring a delivery lead",
    advisors: ["A former CFO", "Two peer founders"],
  },
  motivation: {
    actual_drivers: ["Proving the diagnosis matters", "Control over my calendar"],
    stated_drivers: ["Helping operations teams"],
    energy_amplifiers: ["Process mapping with a real team", "Closing a loop with evidence"],
    energy_drains: ["Sales calls with no operational owner", "Tool demos"],
    peak_state_conditions: ["Two uninterrupted hours", "A messy process to untangle"],
    burnout_signature: "Reading more than building, and rewriting the same proposal",
    relationship_with_money: "A tool for optionality, not a scoreboard",
    relationship_with_recognition: "Wants peer respect, distrusts public praise",
    relationship_with_status: "Uncomfortable with it, still checks the follower count",
    envy_data_points: ["A competitor with a book deal"],
    fear_of_success: "Becoming a manager who no longer does the work",
    what_i_do_when_avoiding: "Reorganise the audit template",
  },
  strengths_and_taste: {
    unfair_advantages: [
      {
        advantage: "Seeing the unowned handoff",
        origin: "Seven years of operational firefighting",
        limitation: "Over-focuses on process when the real issue is a bad hire",
        evidence: "Three clients found the bottleneck in week one",
      },
      {
        advantage: "Credibility with operators",
        origin: "Having done the job",
        limitation: "Less credible with technical buyers",
        evidence: "Referrals from ops directors",
      },
    ],
    what_i_see_that_others_miss: "The gap between two teams that both think they own the process",
    what_people_come_to_me_for: "A straight answer about what to fix first",
    assumed_common_skill: "Reading a process map",
    taste_rules: ["If it needs a legend, it's too complicated", "No dashboard without a decision attached"],
    excellent_example: { reference: "A one-page handoff map", why: "It changed the conversation in ten minutes" },
    embarrassing_example: { reference: "A 40-slide audit deck", why: "Nobody read it" },
    criticism_i_accept: "I can be dismissive of tools before understanding them",
  },
  credibility: {
    credentials_that_open_doors: ["Former ops director at a known logistics company"],
    credentials_that_are_decoration: ["A project management certification"],
    proudest_result: {
      result: "Invoice reconciliation cut from 14 to 3 hours per week",
      numbers: "11 hours saved weekly, two staff",
      timeline: "Six weeks",
      unpretty_parts: "The first two weeks broke the finance team's routine",
    },
    paid_dearly_lessons: [
      "Never start a build without a named process owner",
      "A signed proposal does not mean access will be granted",
    ],
    public_scars: ["The cancelled automation programme"],
    private_scars: ["A client relationship that ended badly in 2022"],
    what_people_get_wrong_about_my_success: "That it came from content rather than referrals",
    claims_i_cannot_make: ["Any guarantee of headcount reduction"],
  },
  communication_identity: {
    argue_when_certain: "States the conclusion, then one piece of evidence, then stops",
    argue_when_uncertain: "Asks questions and thinks out loud",
    disagreement_style: "Concede the reasonable part, then name the specific difference",
    recurring_metaphors: [
      { metaphor: "Plumbing", source: "Logistics operations", used_for: "Handoffs and pressure" },
      { metaphor: "Maintenance", source: "Machines", used_for: "Automation decay" },
    ],
    humor_style: "Dry, understated, never at a client's expense",
    profanity_policy: "Occasional, never in published writing",
    emoji_policy: "None",
    slang_policy: "None",
    registers: {
      excited: "Talks faster, uses more detail, interrupts himself",
      teaching: "Slower, one idea at a time, checks understanding",
      selling: "Shorter, direct, states the scope and the exclusion",
    },
    story_opening: "A specific moment in a meeting",
    argument_closing: "A one-line implication",
    thinking_shape: "Lists and maps, then prose",
    overused_phrases: ["the boring part"],
    forbidden_phrases: ["game-changer", "revolutionary", "10x", "unlock"],
    filler_words: ["look", "right"],
    sentence_rhythm: "Short, declarative, occasional longer sentence for contrast",
    unknown_handling: "Says 'I don't know, I'd measure it'",
  },
  creative_process: {
    idea_sources: ["Client calls", "Delivery failures", "A recurring question from operators"],
    pre_writing_ritual: "Walk, then write the first sentence by hand",
    unpublishable_draft: "A rant about a vendor",
    shipping_test: "Would an ops director recognise their week in it?",
    what_i_edit_out: ["Adjectives", "Explanations of the joke", "Hedges"],
    write_to_think_or_think_to_write: "Write to think",
    proudest_piece: { reference: "The handoff teardown", why_it_worked: "It named something readers felt but had not articulated" },
    regretted_piece: { reference: "A tool listicle", why: "It attracted the wrong readers" },
    refusals: ["Tool roundups", "Predictions about AI"],
  },
  boundaries: {
    forbidden_topics: ["Politics", "Client disputes", "Layoffs at named companies"],
    forbidden_claims: ["Guaranteed headcount reduction", "Specific ROI timelines"],
    forbidden_attributions: ["Client names without written permission"],
    client_confidentiality_rules: ["No sector + headcount + city combination"],
    regulated_constraints: ["No legal or financial advice"],
    personal_life_limits: ["No family details", "No health details"],
    employer_or_contract_limits: ["A 2022 client NDA covers the industry until 2027"],
    leak_risk: "Anonymized examples can still identify a client through context",
  },
  contradictions: [
    {
      tension: "Wants scale but distrusts management",
      side_a: "Talks about hiring a delivery lead",
      side_b: "Refuses to delegate client-facing work",
      context_where_a_shows: "Planning sessions",
      context_where_b_shows: "Every delivery sprint",
      resolved: false,
    },
    {
      tension: "Preaches maintenance but under-documents his own work",
      side_a: "Sells runbooks to clients",
      side_b: "His own audit rubric is undocumented",
      context_where_a_shows: "Client delivery",
      context_where_b_shows: "Internal operations",
      resolved: false,
    },
  ],
  anti_profile: {
    description: "A consultant who has never run an operation but sells frameworks about them",
    what_i_dislike_about_them: ["Certainty without evidence", "Frameworks with no failure mode"],
    fair_criticism_of_me: "I can be dismissive of tools before understanding them",
    accusation_that_stings: "You sell audits because you're afraid to be judged on delivery",
  },
  direction: {
    goal_12_months: "Six retainer clients and £500k revenue",
    identity_required: "A person who runs a system, not just projects",
    failure_definition_3_years: "Still trading time for money with no delivery lead",
    stated_motive: "Help operations teams stop drowning",
    unspoken_motive: "Prove the diagnosis was the valuable part",
    what_to_give_up: "Being the only person who can deliver",
    avoided_test: "Hiring and trusting a delivery lead",
    waiting_for_permission_to: "Publish a book",
  },
  voice_style_card: {
    default_register: "teaching",
    sentence_length_distribution: "6–14 words typical, one longer sentence per paragraph",
    paragraph_length: "1–3 sentences",
    line_break_habit: "Blank line between paragraphs",
    opening_moves: ["Specific observed detail", "Number with a date", "A line someone said"],
    closing_moves: ["One-line implication", "Experience-based question"],
    punctuation_habits: "Full stops, few commas, no exclamation marks",
    capitalization_habits: "Sentence case",
    rhetorical_devices: ["Contrast", "Concession then disagreement", "Concrete example"],
    question_frequency: "One question maximum per post",
    first_person_stance: "I for judgment, we for delivery",
    hedge_level: "Low on diagnosis, high on forecasts",
    certainty_language: ["Here's what I'd check", "In my experience", "I don't know yet"],
    signature_phrases: ["the boring part", "that's the whole job", "measure it or it didn't happen"],
    banned_phrases: ["game-changer", "revolutionary", "10x", "unlock", "seamless"],
    emoji_usage: "None",
    hashtag_usage: "None",
    cta_style: "One action, stated plainly, no urgency",
    story_to_lesson_ratio: "70% story and evidence, 30% lesson",
    exemplar_post_ids: ["post-handoff-nobody-owns", "post-maintenance-decay", "post-audit-before-build"],
    anti_exemplar_ids: ["post-tool-listicle"],
  },
  calibration: {
    passed_read_back: true,
    last_calibration_date: "2026-11-30",
    sentences_rejected_as_not_me: [
      "Unlock your operational potential",
      "We leverage cutting-edge automation to 10x your team",
    ],
    preferred_version_notes:
      "Shorter version with a concrete number was preferred over the metaphor version",
  },
  evidence: {
    observed: ["Published posts", "Voice notes", "Delivery records"],
    self_reported: ["Origin story", "Values ranking"],
    inferred: ["Envy data point"],
    contradictions_between_sources: ["Says he delegates; delivery records show otherwise"],
  },
  validation: {
    confidence_by_section: {
      identity: "high",
      worldview: "high",
      values: "high",
      decision_architecture: "medium",
      motivation: "medium",
      strengths_and_taste: "high",
      credibility: "high",
      communication_identity: "high",
      creative_process: "medium",
      boundaries: "high",
      contradictions: "high",
      anti_profile: "medium",
      direction: "medium",
      voice_style_card: "high",
      calibration: "high",
    },
    fields_below_medium_confidence: ["decision_architecture.advisors", "motivation.envy_data_points"],
    next_validation_steps: ["Record one unedited voice note per register"],
  },
};

const ICP_PROFILE = {
  profile_type: "icp_profile",
  schema_version: "1.0.0",
  metadata: {
    icp_name: "The operations director drowning in handoffs",
    one_line_definition:
      "An ops director or COO at a 50–300 person B2B company who owns the systems but not the engineering capacity",
    profile_purpose: "Drive hooks, objections, proof selection, and CTA choice for all three post purposes",
    segment_rank: 1,
    profile_version: "1.0.0",
    last_updated: "2026-11-30",
    owner: "Daniel Okafor",
    overall_confidence: "medium",
    sources: [
      { type: "client_call", reference: "12 discovery calls, 2025–2026", date: "2026-10", notes: "Recurring language captured verbatim" },
    ],
    open_questions: ["How much budget authority sits with the COO versus the CFO"],
    seeded: true,
  },
  definition: {
    situation_based_definition:
      "They have three or more disconnected operational tools, a team of 20–100 people doing manual handoffs, and no one whose job is to own the process end to end.",
    demographics: {
      age_range: "32–50",
      location: ["UK", "Ireland", "Netherlands"],
      languages: ["English"],
      education: "Mixed; operational experience matters more than credentials",
      income_or_budget: "£90k–£160k salary; controls £50k–£300k of operational budget",
    },
    firmographics: {
      company_size: "50–300 employees",
      revenue_range: "£5M–£60M",
      industries: ["B2B SaaS", "Logistics", "Professional services"],
      business_model: "Recurring revenue or project-based services",
      geography: ["UK", "EU"],
      tech_stack: ["HubSpot or Salesforce", "A project tool", "Spreadsheets holding the real process"],
      team_context: "Operations team of 5–30, often with one analyst and no engineers",
    },
    role_context: {
      titles: ["Head of Operations", "Operations Director", "COO", "Head of Delivery"],
      seniority: "Director or C-level",
      reports_to: "Founder or CEO",
      team_size: "5–30",
      owns_metrics: ["Delivery time", "Error rate", "Cost per order", "Team utilisation"],
      daily_reality: "Half the week in meetings, the other half firefighting handoffs",
      calendar_pressure: "Quarter end and month end",
    },
    segments: [
      {
        name: "Logistics and fulfilment operators",
        definition: "50–150 people, high transaction volume, manual reconciliation",
        why_it_pays: "Clear cost of error and a measurable time saving",
        why_it_refers: "Tight peer networks",
        why_it_is_enjoyable: "The process is visible and the win is concrete",
        priority: "primary",
      },
      {
        name: "Professional services COOs",
        definition: "60–200 people, project-based delivery, utilisation pressure",
        why_it_pays: "High margin and fast decisions",
        why_it_refers: "Less likely; competitive peers",
        why_it_is_enjoyable: "Messier process, more judgment",
        priority: "secondary",
      },
    ],
    named_examples: [
      { label: "90-person logistics firm", context: "Two finance staff reconciling invoices manually", outcome: "11 hours/week saved", anonymized: true },
    ],
  },
  trigger_and_situation: {
    trigger_events: [
      "A key ops person resigns and takes undocumented process knowledge with them",
      "Month-end close slips two days for the third month in a row",
      "A new client contract adds a process the team cannot absorb",
      "A failed automation project leaves the team suspicious of tools",
    ],
    recurring_vs_one_off: "Recurring: resignations and month-end; one-off: acquisitions and new contracts",
    prior_attempts: [
      { attempt: "Hired a freelancer to build Zapier flows", cost: "£8k and three months", why_it_failed: "Nobody owned the process after handover" },
      { attempt: "Bought a new operations platform", cost: "£40k annual licence", why_it_failed: "Adoption stalled because the old process was never removed" },
    ],
    cost_of_inaction: "20–40 hours of skilled time per week plus error rework and overtime",
    urgency_source: "Board pressure on cost per order and an upcoming audit",
    buying_sequence: ["situation", "trigger", "search", "shortlist", "decision"],
  },
  jobs_to_be_done: {
    functional_jobs: ["Stop the manual handoff", "Make the process visible", "Reduce errors without hiring"],
    emotional_jobs: ["Feel in control again", "Stop dreading month end"],
    social_jobs: ["Be seen as the operator who fixed it", "Not be blamed for the next failure"],
    unspoken_job: "Cover for the fact that they don't have engineering capacity",
    do_nothing_alternative: "Absorb overtime and hope the next hire fixes it",
    hiring_criteria: ["Has done the job", "Can diagnose before selling", "Will document and hand over"],
  },
  awareness_and_sophistication: {
    primary_awareness_level: "problem_aware",
    awareness_by_segment: [
      {
        segment: "Logistics operators",
        level: "problem_aware",
        what_they_know: "The handoff is expensive",
        what_they_misbelieve: "That a better tool will fix it",
      },
      {
        segment: "Professional services COOs",
        level: "solution_aware",
        what_they_know: "Consultants exist for this",
        what_they_misbelieve: "That implementation is the hard part",
      },
    ],
    market_sophistication_stage: 3,
    claims_that_no_longer_land: ["We automate your workflows", "AI-powered efficiency", "Digital transformation"],
    jargon_fluency: "Fluent in operations language; skeptical of AI language",
    opening_move_implication:
      "Name the specific handoff and its cost before offering any solution",
  },
  psychographics: {
    pains: [
      "Process knowledge lives in one person's head",
      "Three tools that don't talk to each other",
      "Constant rework from order-entry errors",
      "No budget for an engineering hire",
    ],
    fears: [
      "The next resignation will break operations",
      "Being blamed for a failed automation project",
      "Looking incompetent in front of the board",
    ],
    shames: [
      "Still using spreadsheets for the core process",
      "Not understanding what the tools actually do",
    ],
    angers: [
      "Vendors selling tools without understanding the process",
      "Consultants who leave before handover",
    ],
    frustrations: [
      "Every fix creates two new manual steps",
      "IT review takes longer than the project",
    ],
    keeps_them_awake_at_night: [
      "Month-end close failing again",
      "The ops lead handing in notice",
    ],
    quiet_envy: ["Peers whose teams seem to run themselves"],
    identity_threats: ["Being seen as the bottleneck"],
    lies_theyve_been_told: [
      "You need to digitise everything",
      "AI will replace the manual work",
      "A new platform will solve adoption",
    ],
    beliefs_to_validate: ["Manual work is a symptom", "A process nobody owns will break"],
    beliefs_to_shift: ["Tool choice is the main lever", "Automation is an IT project"],
    worldview_summary:
      "Operations is under-invested and under-respected; the people closest to the work know what is broken but have no authority to fix it.",
    self_story_about_why_not_fixed:
      "We've been too busy keeping the lights on to fix the system",
  },
  objections_and_trust: {
    objections: [
      {
        rank: 1,
        verbatim: "We tried automation and it broke",
        type: "trust",
        underlying_fear: "Being blamed again",
        proof_that_works: "A maintenance retainer and a named failure mode",
        proof_that_fails: "Client logos",
        handling_angle: "Name what usually breaks and why",
      },
      {
        rank: 2,
        verbatim: "We don't have the budget for a consultant",
        type: "price",
        underlying_fear: "Wasting money on another deck",
        proof_that_works: "Fixed-scope audit with a costed bottleneck list",
        proof_that_fails: "Hourly rates",
        handling_angle: "Compare to the cost of the manual hours",
      },
      {
        rank: 3,
        verbatim: "IT will never approve it",
        type: "authority",
        underlying_fear: "Internal conflict",
        proof_that_works: "A security-friendly delivery plan and a prior IT review",
        proof_that_fails: "Assurances",
        handling_angle: "Bring IT into week one",
      },
    ],
    trusted_sources: ["Peers in similar companies", "A former colleague who has done it", "Operators, not analysts"],
    instant_skepticism_triggers: ["AI buzzwords", "Guaranteed ROI", "Follower-count social proof"],
    proof_hierarchy: ["Before/after with a number", "A peer's account", "A delivery artifact", "A credential"],
    unspoken_objection: "If this works, what does my team do?",
  },
  buying_process: {
    decision_role: "Recommender with budget influence; CEO signs above £10k",
    decision_committee: ["Ops director", "CEO", "Finance lead", "IT/security"],
    budget_range: "£3k–£20k per project; retainers from opex",
    budget_owner: "Ops director for audits, CEO for sprints",
    typical_cycle_length: "3–5 weeks to audit, 6–10 weeks to sprint",
    evaluation_criteria: ["Has done the job", "Diagnosis before build", "Documentation and handover", "Fixed scope"],
    alternatives_considered: ["Freelance automation builder", "New platform", "Internal hire", "Do nothing"],
    switching_costs: ["Team retraining", "IT review", "Political capital"],
    personal_risk_if_it_fails: "The ops director's credibility with the CEO",
    smallest_first_commitment: "A paid audit, or a 45-minute process review",
  },
  information_diet: {
    creators_followed: ["Operations-focused LinkedIn creators", "Supply chain newsletters"],
    publications: ["Industry trade press", "Sifted"],
    podcasts: ["Operations and logistics podcasts"],
    communities: ["Ops director Slack groups", "Peer networks"],
    platform_behavior: {
      linkedin: "Scrolls at 7–8am and 9pm; saves process teardowns",
      x: "Rarely uses it professionally",
      other: "Reads newsletters on mobile",
    },
    scroll_save_share_comment: {
      scrolls_past: ["Motivational posts", "AI hype", "Tool listicles"],
      saves: ["Process maps", "Teardowns", "Checklists"],
      shares: ["Posts that make their team look good"],
      comments_on: ["Posts that describe their exact week"],
    },
    preferred_formats: ["Teardown", "Before/after case", "Checklist", "Short essay"],
    consumption_times: "Early morning and late evening",
  },
  language: {
    words_they_use: [
      "handoff",
      "bottleneck",
      "month end",
      "rework",
      "manual process",
      "throughput",
      "utilisation",
      "cost per order",
      "owner",
      "runbook",
    ],
    words_to_avoid: ["synergy", "digital transformation", "leverage", "AI-powered", "best-in-class"],
    problem_language: ["We're drowning in handoffs", "Nobody owns the process", "It works until someone leaves"],
    outcome_language: ["It just runs", "We stopped chasing it", "The team stopped doing overtime"],
    category_language: "Operations consultant, automation partner, process fixer",
    jargon_tolerance: "High for operations, low for AI",
    reading_level: "Grade 9",
    metaphors: ["Plumbing", "Traffic", "Maintenance"],
    verbatim_quotes: [
      {
        quote: "We tried automation and it broke in three months",
        source_type: "discovery_call",
        context: "Logistics ops director",
        date: "2025-11",
      },
      {
        quote: "I don't need another dashboard, I need someone to tell me what to fix first",
        source_type: "discovery_call",
        context: "SaaS COO",
        date: "2026-03",
      },
    ],
  },
  transformation: {
    before: {
      functional: "20–40 hours/week of manual handoffs",
      emotional: "Dread before month end",
      social: "Seen as the team that always firefights",
      identity: "The bottleneck",
    },
    after: {
      functional: "The process runs with 3 hours of oversight",
      emotional: "Calm month end",
      social: "Seen as the operator who fixed it",
      identity: "The person who made operations legible",
    },
    first_measurable_change: "Hours per week on the handoff",
    first_felt_change: "The first quiet month end",
    testimonial_sentence: "They found the handoff nobody owned before they sold us anything.",
    cost_of_success: "Less heroic firefighting, which some operators quietly miss",
  },
  anti_icp: {
    description: "A 10-person startup with no operations owner looking for a cheap automation",
    red_flags: ["No named process owner", "Wants a tool recommendation in the first call", "Asks for hourly rates"],
    disqualifiers: [
      { signal: "Under 30 employees", reason: "No process complexity to justify the audit", messaging_risk: "Attracts price-sensitive buyers" },
      { signal: "No ops owner", reason: "Nobody to implement or maintain", messaging_risk: "Delivery failure blamed on us" },
      { signal: "Wants a build without diagnosis", reason: "Repeats the failure mode we exist to prevent", messaging_risk: "Undermines positioning" },
    ],
    adjacent_but_wrong: ["Enterprise transformation programmes", "IT managed services"],
  },
  content_implications: {
    hook_material: ["The 3am thought about month end", "The resignation that breaks the process", "The failed automation"],
    proof_required_by_objection: [
      { objection: "We tried automation and it broke", proof: "Maintenance retainer plus a named failure mode" },
      { objection: "No budget", proof: "Costed hours saved in the audit" },
    ],
    cta_policy_by_awareness: [
      { awareness_level: "unaware", credible_cta: "Follow for process teardowns", forbidden_cta: "Book a call" },
      { awareness_level: "problem_aware", credible_cta: "Save the checklist", forbidden_cta: "Buy now" },
      { awareness_level: "solution_aware", credible_cta: "Compare audit versus build", forbidden_cta: "Limited spots" },
      { awareness_level: "product_aware", credible_cta: "Book an audit call", forbidden_cta: "Fake urgency" },
      { awareness_level: "most_aware", credible_cta: "Book a call", forbidden_cta: "Guaranteed results" },
    ],
    topics_to_own: ["Handoffs", "Process debt", "Automation maintenance", "Audit before build"],
    topics_to_avoid: ["AI politics", "Tool comparisons", "Layoffs"],
    purpose_fit: {
      attract: "Logistics operators with a visible handoff problem",
      nurture: "Past audit clients and peer referrals",
      convert: "Ops directors who have already asked about a sprint",
    },
  },
  evidence: {
    observed: ["Discovery call transcripts", "Client time logs", "Support tickets"],
    inferred: ["Budget ranges"],
    assumed: ["Reading level"],
    contradictions: ["Says price is the main objection; two of three losses were IT review delays"],
  },
  validation: {
    confidence_by_section: {
      definition: "high",
      trigger_and_situation: "high",
      jobs_to_be_done: "medium",
      awareness_and_sophistication: "medium",
      psychographics: "high",
      objections_and_trust: "high",
      buying_process: "medium",
      information_diet: "low",
      language: "high",
      transformation: "high",
      anti_icp: "high",
      content_implications: "high",
    },
    fields_below_medium_confidence: ["information_diet", "buying_process.decision_committee"],
    next_validation_steps: ["Interview three churned prospects", "Log objection reasons in the CRM"],
  },
};

const MARKETING_STRATEGY = {
  profile_type: "marketing_strategy",
  schema_version: "1.0.0",
  metadata: {
    profile_version: "1.0.0",
    last_updated: "2026-11-30",
    overall_confidence: "medium",
    open_questions: ["Whether the newsletter sponsorship produces retainers or only audits"],
    seeded: true,
  },
  market_thesis: {
    shift: "Operations teams are being asked to absorb more volume without adding headcount",
    evidence: "Three clients cited board-level cost-per-order targets in 2026",
    dominant_narrative: "Automate everything with AI",
    where_it_is_wrong: "Automating an unowned process makes the failure faster, not smaller",
    forced_tradeoff: "Buy a platform or hire an engineer; both assume the process is already understood",
    timing_argument: "Hiring is slow and expensive; the process debt compounds every quarter",
    bear_case: "AI tooling improves enough that mapping becomes trivial, reducing the value of diagnosis",
    adjacent_threat: "Operations platforms bundling implementation services",
  },
  messaging: {
    core_message: "Map the handoff before you automate it.",
    supporting_messages: [
      { message: "A process nobody owns will always break", proof: "Three client maps found an unowned handoff in week one", excluded_claim: "No claim about headcount" },
      { message: "Automation decays without maintenance", proof: "Six of nine builds needed intervention within a year", excluded_claim: "No claim that all automation fails" },
      { message: "Diagnosis is a deliverable, not a sales call", proof: "Fixed-price audit with a costed bottleneck list", excluded_claim: "No claim of guaranteed ROI" },
    ],
    overused_message: "Automation saves time",
    underused_message: "Maintenance is the real product",
    wrong_buyer_message: "AI-powered transformation",
    desired_client_relay: "They found the handoff nobody owned before they sold us anything.",
  },
  segments: {
    positioning_statement:
      "For operations directors at 50–300 person B2B companies, Northline maps the unowned handoff before automating it, so the fix survives the next reorganisation.",
    ranked: [
      {
        segment: "Logistics operators",
        pays_fastest: true,
        pays_most: false,
        refers_best: true,
        strategic_value: "Clear cost of error and tight peer networks",
        entry_offer: "Operations Audit",
        required_proof: "Before/after time saving",
      },
      {
        segment: "Professional services COOs",
        pays_fastest: false,
        pays_most: true,
        refers_best: false,
        strategic_value: "Higher margin, messier process",
        entry_offer: "Operations Audit",
        required_proof: "Utilisation improvement",
      },
    ],
    beachhead: "Logistics operators with 50–150 employees",
    repel: ["Pre-revenue startups", "Enterprise transformation programmes"],
    overserved_by_competitors: "Enterprise transformation",
    underserved: "Mid-market operations with no engineering capacity",
  },
  offer_fit: {
    matrix: [
      { offer: "Operations Audit", segment: "Logistics", awareness_level: "problem_aware", prerequisite_belief: "The process is the problem, not the tool", smallest_yes: "45-minute review", qualifies: "Has a named ops owner" },
      { offer: "Build Sprint", segment: "Logistics", awareness_level: "solution_aware", prerequisite_belief: "Diagnosis precedes build", smallest_yes: "Audit", qualifies: "Budget above £10k" },
      { offer: "Operations Retainer", segment: "Professional services", awareness_level: "product_aware", prerequisite_belief: "Automation needs maintenance", smallest_yes: "Sprint handover", qualifies: "Willing to commit six months" },
    ],
    core_offers: ["Operations Audit", "Build Sprint", "Operations Retainer"],
    funnel_leak: "Between audit and sprint: IT review delays kill momentum",
    misfit_offer: "Retainer pitched to companies without a build",
    conversion_estimates: ["Audit to sprint ~40% (inferred)", "Sprint to retainer ~25% (inferred)"],
  },
  pillars: [
    {
      name: "The unowned handoff",
      point_of_view: "Most operational failures are ownership failures, not tool failures",
      format: "Teardown of an anonymized process",
      purpose_fit: ["attract", "nurture"],
      closest_to_offer: false,
      performance_note: "Highest saves and shares",
    },
    {
      name: "Maintenance over build",
      point_of_view: "The build is the easy part; keeping it working is the product",
      format: "Before/after with a failure mode",
      purpose_fit: ["nurture", "convert"],
      closest_to_offer: true,
      performance_note: "Drives retainer conversations",
    },
    {
      name: "Audit before build",
      point_of_view: "Paying for diagnosis prevents the expensive mistake",
      format: "Short argument with a client example",
      purpose_fit: ["attract", "convert"],
      closest_to_offer: true,
      performance_note: "Best audit conversion",
    },
  ],
  channels: {
    primary: "LinkedIn",
    traffic_channels: {
      organic: ["LinkedIn", "Referrals", "One newsletter sponsorship"],
      paid: [],
      referral: ["Existing clients", "Peer operators"],
      social: ["LinkedIn"],
      search: ["Website case studies"],
    },
    role_by_channel: {
      linkedin: "Primary demand creation and proof",
      newsletter: "Borrowed trust with operations buyers",
      website: "Conversion and credibility",
    },
    cadence: { linkedin: "3 posts/week", newsletter: "none owned", website: "monthly case study" },
    repurposing_path: ["Client call insight → post → case study → audit page"],
    channel_to_cut: "X, because the ICP is not there",
    unfair_distribution: "Warm referrals from a tight logistics peer network",
  },
  conversion: {
    cta_ladder: [
      { rung: "Follow", ask: "Follow for process teardowns", qualifies: "Interest", conversion_rate: "unknown", measured: false, owner: "founder" },
      { rung: "Save", ask: "Save the checklist", qualifies: "Active problem", conversion_rate: "unknown", measured: false, owner: "founder" },
      { rung: "Audit call", ask: "Book a 45-minute process review", qualifies: "Named owner and budget", conversion_rate: "~15% of calls", measured: true, owner: "founder" },
      { rung: "Paid audit", ask: "Book the audit", qualifies: "Budget above £3.5k", conversion_rate: "~40% of reviews", measured: true, owner: "founder" },
    ],
    best_clients_cta: "The 45-minute process review",
    fatigued_cta: "Comment 'AUDIT' for the checklist",
    follow_up_sequence: "One email recap within 24h, one case study, one check-in after 10 days",
    unqualified_cta: "Free automation roadmap",
  },
  proof_strategy: {
    objection_proof_map: [
      { objection: "We tried automation and it broke", proof: "Maintenance retainer plus named failure mode", stage: "solution_aware" },
      { objection: "No budget", proof: "Costed hours saved in the audit", stage: "problem_aware" },
      { objection: "IT will block it", proof: "Security-friendly delivery plan", stage: "product_aware" },
    ],
    early_proof: ["Before/after time saving"],
    late_proof: ["Delivery runbook", "Reference call"],
    missing_proof: ["A retention rate for retainers", "A measured time-to-value"],
    overused_proof: "17 sprints delivered",
    cfo_proof: "Cost per order before and after",
  },
  calendar: {
    purpose_ratio: { attract: 60, nurture: 30, convert: 10 },
    recurring_series: ["Monthly teardown", "Quarterly maintenance audit"],
    campaign_triggers: ["Capacity opening", "New case study", "Quarter end"],
    planning_horizon: "Two weeks",
    sustainable_minimum: "Two posts per week",
    bad_month_signals: ["All posts are convert", "No client example for three weeks"],
    repost_rule: "Repeat a teardown after 90 days with a new example",
    evergreen_vs_dated: "Teardowns are evergreen; tool commentary is dated",
  },
  measurement: {
    kpi_targets: ["Audit calls per month: 8", "Audit-to-sprint: 40%", "Retainer churn: <1/year"],
    leading_indicator: "Saves per teardown post",
    vanity_metrics_to_drop: ["Impressions", "Follower growth"],
    baselines: { audit_calls_per_month: 5, audit_to_sprint: 0.35 },
    attribution_method: "Ask on the first call; tag in the CRM",
    strategy_change_trigger: "Two quarters of declining audit conversion",
  },
  guardrails: {
    capacity_cap: "Three concurrent sprints; six retainers",
    forbidden_promises: ["Guaranteed headcount reduction", "Fixed ROI timelines"],
    regulatory_constraints: ["No legal or financial advice"],
    refused_growth_tactics: ["Fake scarcity", "Engagement pods", "Cold DM automation"],
    delivery_nightmare_claim: "We will automate everything in 30 days",
    ethical_marketing_definition:
      "Only claim what a client could verify, and only sell what delivery can support",
  },
  content_implications: {
    purpose_split: "60% attract, 30% nurture, 10% convert",
    stage_map: [
      { stage: "problem_aware", pillar: "The unowned handoff", cta: "Save the checklist" },
      { stage: "solution_aware", pillar: "Audit before build", cta: "Book a 45-minute review" },
      { stage: "product_aware", pillar: "Maintenance over build", cta: "Book the audit" },
    ],
    pillar_rotation: {
      attract: "The unowned handoff",
      nurture: "Maintenance over build",
      convert: "Audit before build",
    },
    cta_by_stage: [
      { awareness: "unaware", cta: "Follow" },
      { awareness: "problem_aware", cta: "Save the checklist" },
      { awareness: "solution_aware", cta: "Book a 45-minute review" },
      { awareness: "product_aware", cta: "Book the audit" },
      { awareness: "most_aware", cta: "Book the audit" },
    ],
    campaign_windows: ["Quarter end", "When a retainer slot opens"],
    measurement_plan: ["Saves per post", "Audit calls attributed to LinkedIn"],
  },
  evidence: {
    analytics: ["LinkedIn saves and profile visits"],
    crm: ["Call source and objection notes"],
    published: ["Post archive"],
    self_reported: ["Conversion estimates"],
    assumed: ["Information diet"],
  },
  validation: {
    confidence_by_section: {
      market_thesis: "medium",
      messaging: "high",
      segments: "medium",
      offer_fit: "medium",
      pillars: "high",
      channels: "high",
      conversion: "medium",
      proof_strategy: "high",
      calendar: "medium",
      measurement: "low",
      guardrails: "high",
      content_implications: "high",
    },
    fields_below_medium_confidence: ["conversion.cta_ladder", "measurement.baselines"],
    next_validation_steps: ["Instrument call source in the CRM", "Track saves per post for 8 weeks"],
  },
};

const DEMO_PROFILES: Record<ProfileType, Record<string, unknown>> = {
  business_context: BUSINESS_CONTEXT,
  brand_voice: BRAND_VOICE,
  marketing_strategy: MARKETING_STRATEGY,
  icp_profile: ICP_PROFILE,
  personal_profile: PERSONAL_PROFILE,
};

async function main() {
  const force = process.argv.includes("--force");
  const types = Object.keys(DEMO_PROFILES) as ProfileType[];

  const identity = await getOrCreateIdentity({
    slug: "daniel-okafor",
    name: "Daniel Okafor",
    company: "Northline Systems",
  });
  await setActiveIdentity(identity.id);
  console.log(`Identity: ${identity.name} (${identity.slug})`);

  for (const type of types) {
    const existing = await getProfile(type, identity.id);
    if (existing && !force) {
      console.log(`skip    ${type} (exists, use --force to overwrite)`);
      continue;
    }

    const { profile, completeness } = await saveProfile(
      type,
      DEMO_PROFILES[type],
      "seed: demo founder",
      identity.id,
    );

    let activation = "not activated";
    if (completeness.percent >= 80) {
      await activateProfile(type, identity.id);
      activation = "activated";
    }

    console.log(
      `seeded  ${type} v${profile.version} · ${completeness.percent}% · ${activation}`,
    );
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
