import type { ProfileType } from "@/lib/schemas/profiles";

/**
 * Top-level field names each section must use. The interview model is told
 * these names and the save tool rejects a section that contains none of them.
 * Without this, a model invents plausible keys (`offers.offers` instead of
 * `offers.ladder`) and the renderers silently read nothing.
 */
export const SECTION_FIELDS: Record<ProfileType, Record<string, string[]>> = {
  personal_profile: {
    identity: [
      "full_name","public_roles","rejected_labels","private_self_description",
      "origin_story","current_chapter","identity_becoming","known_for",
      "want_to_be_known_for","pretending_not_to_want",
    ],
    worldview: [
      "contrarian_beliefs","abandoned_beliefs","beliefs_about_success",
      "beliefs_about_money","beliefs_about_work","unwilling_to_believe",
      "intellectual_influences","public_vs_private_doubt",
    ],
    values: [
      "ranked_under_pressure","non_negotiables","lines_not_crossed","story_of_cost",
      "what_i_judge_others_for","what_i_forgive_easily","would_quit_condition",
      "values_i_claim_but_break","unwilling_to_sell",
    ],
    decision_architecture: [
      "core_heuristics","instinct_triggers","data_i_trust","data_i_ignore",
      "regret_pattern","reversible_vs_irreversible","decision_under_pressure",
      "decision_with_time","most_consequential_decision","decision_avoided_now","advisors",
    ],
    motivation: [
      "actual_drivers","stated_drivers","energy_amplifiers","energy_drains",
      "peak_state_conditions","burnout_signature","relationship_with_money",
      "relationship_with_recognition","relationship_with_status","envy_data_points",
      "fear_of_success","what_i_do_when_avoiding",
    ],
    strengths_and_taste: [
      "unfair_advantages","what_i_see_that_others_miss","what_people_come_to_me_for",
      "assumed_common_skill","taste_rules","excellent_example","embarrassing_example",
      "criticism_i_accept",
    ],
    credibility: [
      "credentials_that_open_doors","credentials_that_are_decoration","proudest_result",
      "paid_dearly_lessons","public_scars","private_scars",
      "what_people_get_wrong_about_my_success","claims_i_cannot_make",
    ],
    communication_identity: [
      "argue_when_certain","argue_when_uncertain","disagreement_style","recurring_metaphors",
      "humor_style","profanity_policy","emoji_policy","slang_policy","registers",
      "story_opening","argument_closing","thinking_shape","overused_phrases",
      "forbidden_phrases","filler_words","sentence_rhythm","unknown_handling",
    ],
    creative_process: [
      "idea_sources","pre_writing_ritual","unpublishable_draft","shipping_test",
      "what_i_edit_out","write_to_think_or_think_to_write","proudest_piece",
      "regretted_piece","refusals",
    ],
    boundaries: [
      "forbidden_topics","forbidden_claims","forbidden_attributions",
      "client_confidentiality_rules","regulated_constraints","personal_life_limits",
      "employer_or_contract_limits","leak_risk",
    ],
    contradictions: [],
    anti_profile: [
      "description","what_i_dislike_about_them","fair_criticism_of_me",
      "accusation_that_stings",
    ],
    direction: [
      "goal_12_months","identity_required","failure_definition_3_years","stated_motive",
      "unspoken_motive","what_to_give_up","avoided_test","waiting_for_permission_to",
    ],
    voice_style_card: [
      "default_register","sentence_length_distribution","paragraph_length","line_break_habit",
      "opening_moves","closing_moves","punctuation_habits","capitalization_habits",
      "rhetorical_devices","question_frequency","first_person_stance","hedge_level",
      "certainty_language","signature_phrases","banned_phrases","emoji_usage",
      "hashtag_usage","cta_style","story_to_lesson_ratio","exemplar_post_ids","anti_exemplar_ids",
    ],
    calibration: [
      "passed_read_back","last_calibration_date","sentences_rejected_as_not_me",
      "preferred_version_notes",
    ],
  },

  icp_profile: {
    definition: [
      "situation_based_definition","demographics","firmographics","role_context",
      "segments","named_examples",
    ],
    trigger_and_situation: [
      "trigger_events","recurring_vs_one_off","prior_attempts","cost_of_inaction",
      "urgency_source","buying_sequence",
    ],
    jobs_to_be_done: [
      "functional_jobs","emotional_jobs","social_jobs","unspoken_job",
      "do_nothing_alternative","hiring_criteria",
    ],
    awareness_and_sophistication: [
      "primary_awareness_level","awareness_by_segment","market_sophistication_stage",
      "claims_that_no_longer_land","jargon_fluency","opening_move_implication",
    ],
    psychographics: [
      "pains","fears","shames","angers","frustrations","keeps_them_awake_at_night",
      "quiet_envy","identity_threats","lies_theyve_been_told","beliefs_to_validate",
      "beliefs_to_shift","worldview_summary","self_story_about_why_not_fixed",
    ],
    objections_and_trust: [
      "objections","trusted_sources","instant_skepticism_triggers","proof_hierarchy",
      "unspoken_objection",
    ],
    buying_process: [
      "decision_role","decision_committee","budget_range","budget_owner",
      "typical_cycle_length","evaluation_criteria","alternatives_considered",
      "switching_costs","personal_risk_if_it_fails","smallest_first_commitment",
    ],
    information_diet: [
      "creators_followed","publications","podcasts","communities","platform_behavior",
      "scroll_save_share_comment","preferred_formats","consumption_times",
    ],
    language: [
      "words_they_use","words_to_avoid","problem_language","outcome_language",
      "category_language","jargon_tolerance","reading_level","metaphors","verbatim_quotes",
    ],
    transformation: [
      "before","after","first_measurable_change","first_felt_change",
      "testimonial_sentence","cost_of_success",
    ],
    anti_icp: ["description","red_flags","disqualifiers","adjacent_but_wrong"],
    content_implications: [
      "hook_material","proof_required_by_objection","cta_policy_by_awareness",
      "topics_to_own","topics_to_avoid","purpose_fit",
    ],
  },

  business_context: {
    identity: [
      "one_sentence_description","industry","business_model","stage","entity_type",
      "founded","revenue_streams","top_client_concentration","what_the_business_is_not",
    ],
    offers: [
      "ladder","smallest_paid_commitment","next_step_after_commitment",
      "offer_we_regret","legacy_offers",
    ],
    positioning: [
      "category_the_client_uses","category_we_want","unique_mechanism","why_it_works",
      "rejected_assumptions","exclusions","client_relayed_sentence",
      "hard_to_copy_asset","strongest_criticism",
    ],
    proof: [
      "results","non_testimonial_proof","claims_that_cannot_be_defended",
      "underrated_results","data_gaps_to_close",
    ],
    customers: [
      "top_clients","common_traits","churn_reasons","sales_cycle","stage_that_kills_deals",
      "repeat_or_referral_rate","most_profitable_segment","acquisition_channels","price_sensitivity",
    ],
    operations: [
      "team_structure","max_clients_at_quality","first_failure_point","undocumented_work",
      "onboarding_bottleneck","deliberate_constraints","double_revenue_requirements",
    ],
    economics: [
      "healthy_margin","margin_eroders","fixed_costs","runway_months","cash_conversion_model",
      "biggest_financial_risk","unprofitable_at","cac_including_time",
    ],
    competition: [
      "competitors","do_nothing_alternative","cost_of_doing_nothing","admired_marketing",
      "never_copy","category_leader",
    ],
    strategy: [
      "bets","non_goals","three_year_target","strategy_change_triggers","ego_vs_business_goals",
    ],
    risks: [
      "forbidden_claims","regulated_advice","confidential_clients","indirect_identifiers",
      "sensitive_topics","required_disclaimers","reputation_risks",
    ],
    content_implications: [
      "mentionable_offers_by_awareness","proof_bank","positioning_angles",
      "topics_to_own","topics_to_avoid",
    ],
  },

  brand_voice: {
    relationship: [
      "position","reader_state_shift","authority_claimed","authority_refused","distance",
      "reader_self_image_after","default_reference_goal","what_the_brand_never_asks",
    ],
    stance: [
      "beliefs_to_validate","beliefs_to_challenge","costly_stances","refused_truths",
      "anti_worldview","signature_belief",
    ],
    registers: [
      "teaching","selling","disagreeing","apologising","celebrating",
      "invariants_across_all","worst_register",
    ],
    language: [
      "tone","style_descriptors","signature_phrases","banned_phrases","overused_phrases",
      "jargon_policy","reading_level","sentence_length_distribution","paragraph_length",
      "contractions","fragments","punctuation_habits","metaphor_families",
      "opening_patterns","closing_patterns","first_person_policy",
    ],
    rhetoric: [
      "argument_order","proof_hierarchy","contrast_usage","concession_usage","reframing_usage",
      "story_vs_number","certainty_level","hedging_policy","allowed_devices",
      "forbidden_tactics","disagreement_protocol",
    ],
    formatting: [
      "first_line_rule","line_break_style","list_style","emphasis_style","emoji_policy",
      "hashtag_policy","link_policy","signoff_pattern","length_by_channel",
      "formatting_guidelines","formatting_refusals",
    ],
    boundaries: [
      "anti_voice_description","anti_voice_sample","forbidden_tones","forbidden_topics",
      "forbidden_humor","trust_breakers","parody_exaggeration",
    ],
    references: [
      "admired","effective_but_never_imitated","closest_to_target","target_piece",
      "embarrassing_piece",
    ],
    consistency: [
      "invariants","evolution_notes","other_writers","consistency_mechanism",
      "drift_definition","onboarding_reference",
    ],
    qa_rubric: ["dimensions","pass_rule","calibration_rejections"],
    content_implications: [
      "voice_card","register_map","banned_list","exemplar_ids","personal_vs_brand_precedence",
    ],
  },

  marketing_strategy: {
    market_thesis: [
      "shift","evidence","dominant_narrative","where_it_is_wrong","forced_tradeoff",
      "timing_argument","bear_case","adjacent_threat",
    ],
    messaging: [
      "core_message","supporting_messages","overused_message","underused_message",
      "wrong_buyer_message","desired_client_relay",
    ],
    segments: [
      "positioning_statement","ranked","beachhead","repel","overserved_by_competitors",
      "underserved",
    ],
    offer_fit: [
      "matrix","core_offers","funnel_leak","misfit_offer","conversion_estimates",
    ],
    pillars: [],
    channels: [
      "primary","traffic_channels","role_by_channel","cadence","repurposing_path",
      "channel_to_cut","unfair_distribution",
    ],
    conversion: [
      "cta_ladder","best_clients_cta","fatigued_cta","follow_up_sequence","unqualified_cta",
    ],
    proof_strategy: [
      "objection_proof_map","early_proof","late_proof","missing_proof","overused_proof",
      "cfo_proof",
    ],
    calendar: [
      "purpose_ratio","recurring_series","campaign_triggers","planning_horizon",
      "sustainable_minimum","bad_month_signals","repost_rule","evergreen_vs_dated",
    ],
    measurement: [
      "kpi_targets","leading_indicator","vanity_metrics_to_drop","baselines",
      "attribution_method","strategy_change_trigger",
    ],
    guardrails: [
      "capacity_cap","forbidden_promises","regulatory_constraints","refused_growth_tactics",
      "delivery_nightmare_claim","ethical_marketing_definition",
    ],
    content_implications: [
      "purpose_split","stage_map","pillar_rotation","cta_by_stage","campaign_windows",
      "measurement_plan",
    ],
  },
};

export function expectedFields(
  type: ProfileType,
  section: string,
): string[] | null {
  const fields = SECTION_FIELDS[type]?.[section];
  return fields && fields.length > 0 ? fields : null;
}
