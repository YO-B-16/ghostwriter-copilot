# Scope, Architecture & Design Decisions

**Project:** Context-driven ghostwriting copilot — long-form source → purpose-routed LinkedIn/X posts in the founder's voice.
**Constraints:** single developer, public GitHub repository, deployable and accessible as a single instance.

---

## 1. Reality check

The full vision (5 deep profiles, interview bot, 3 ingestion modes, 2 channels, 3 purposes, QA, GUI, deployment, evaluation) is ~6–8 weeks of solo work. The shipped system is deliberately a vertical slice: every layer is present and demonstrated, none of them exhaustive.

The priority is traceability and justification, not feature count. The strategy is:

> Build the smallest system that exercises every architectural claim, then document the cuts as explicit limitations with a roadmap.

---

## 2. Scope

### Core (shipped)
| # | Capability | Acceptance |
|---|---|---|
| M1 | 5 context profiles as validated JSON, versioned | Schema-valid, `null` for unknowns, version history |
| M2 | Conversational interview bot that builds profiles | Coverage meter, read-back correction, refuses to invent fields |
| M3 | Ingestion: paste, URL (Readability), YouTube (yt-dlp) | Extraction method + confidence stored; visible failure + paste fallback |
| M4 | Content-atom extraction with provenance | Every atom traceable to source + offset/timestamp |
| M5 | Purpose routing (attract/nurture/convert) via `PostBrief` | Brief is a stored object; post is generated from brief, not raw prompt |
| M6 | Channel adaptation (LinkedIn / X) | Length + formatting constraints enforced programmatically |
| M7 | Voice fidelity layer | Style card + retrieved exemplars + critic loop |
| M8 | QA gates: grounding, voice, purpose fit, platform fit, claims/boundaries, safety | Each gate returns pass/fail + reasons; failures block export |
| M9 | Web GUI with run inspector and evaluation view | Run view shows steps, gate verdicts, cost and timing; evaluation tab shows baseline scores |
| M10 | Deployed, password-protected, with verification steps + in-app issue reporting | Public URL, `/health`, feedback → GitHub issue |
| M11 | Evaluation harness with baselines + human rubric | Baselines compared, LLM judge calibrated on a human sample |

### Optional / future
- Second hypothetical founder for the transferability demo.
- Export to Markdown/CSV; draft comparison view.
- Interview resume across sessions.

### Out of scope (documented as limitations)
- Multi-tenant / teams / roles.
- Auto-publishing to LinkedIn/X APIs.
- Email/RSS inbox ingestion.
- Model fine-tuning.
- Mobile layout, i18n of the UI (output language is supported).
- Separate vector database; retrieval is lexical until an embedding provider is added.
- Real-time collaboration.

---

## 3. Stack decision (and a reversal)

The first instinct was Next.js + FastAPI + Python. For a solo build that is reversed in favour of a **single TypeScript application**. Reasons:

- Two deploy targets + two toolchains + duplicated types is the most common way a solo project loses a week.
- The only Python-specific needs are `yt-dlp` (a binary, callable from Node) and `trafilatura` (replaceable by `@mozilla/readability`).
- Evaluation scripts and the harness are simpler when they share the app's types.

**Stack:**
- Next.js 15 (App Router) + TypeScript + Tailwind CSS
- Postgres + Drizzle ORM (Postgres full-text search for atom retrieval)
- Auth: single-user password (scrypt) + signed session cookie (`jose`)
- AI: OpenAI-compatible provider adapter with Zod-validated structured outputs (DeepSeek by default)
- `yt-dlp` and `python3` installed in the Docker image; invoked with timeout + output cap
- Deploy: single Docker image on Railway/Fly + managed Postgres (Vercel serverless cannot host the `yt-dlp` binary)

**Trade-off accepted:** no Python ML ecosystem. Evaluation uses TS + API calls. This is a deliberate constraint-driven decision.

---

## 4. Architecture

```
┌──────────────────────────────────────────────────────────────┐
│ Next.js app (single deployable)                              │
│                                                              │
│  UI:  Copilot chat │ Profiles │ Sources │ Generate │ Runs    │
│       Eval │ Voice │ Identities │ Settings                   │
│                                                              │
│  Route handlers / server actions                             │
│    ├─ copilot (tool-calling loop)                            │
│    ├─ profiles (CRUD + versioning + completeness)            │
│    ├─ ingest (paste | url | youtube)                         │
│    ├─ pipeline (orchestrator, synchronous)                   │
│    ├─ eval (harness endpoints)                               │
│    └─ feedback → GitHub Issues API                           │
│                                                              │
│  Core (pure TS, unit-tested)                                 │
│    ├─ schemas/ (Zod: profiles, brief, draft, qa)             │
│    ├─ prompts/ (templates + renderers + token budgets)       │
│    ├─ policy/ (purpose rules, channel rules, CTA ladders)    │
│    ├─ pipeline/ (gates: grounding, voice, purpose, platform, │
│    │             claims/boundaries, safety)                  │
│    └─ ai/ (LLM adapter, pricing, cost ledger)                │
└───────────────────────────┬──────────────────────────────────┘
                            │
                  Postgres
                  identities · profiles · profile_versions
                  sources · atoms · briefs · drafts · qa_reviews
                  runs · run_steps · llm_calls
                  interview_sessions · chat_sessions
                  eval_cases · eval_scores
```

**Why synchronous orchestration:** no queue service in a solo build. The pipeline runs inside a long-lived route; every step writes to `run_steps` so a refresh or crash leaves an inspectable trace. Vercel is excluded precisely because of timeout limits — Docker on Railway has none at this scale. Documented as a known limitation (no resumability, no horizontal scale).

---

## 5. Data model (core tables)

| Table | Purpose | Key fields |
|---|---|---|
| `identities` | founder workspace scoping | `name`, `slug`, `is_synthetic`, `active` |
| `profiles` | current profile per type | `type`, `version`, `json`, `status`, `completeness` |
| `profile_versions` | immutable history | `profile_id`, `version`, `json`, `reason` |
| `interview_sessions` | chat state | `profile_type`, `covered_sections`, `open_questions` |
| `interview_turns` | transcript | `session_id`, `role`, `content`, `tool_calls` |
| `sources` | ingested input | `kind`, `url`, `raw_text`, `hash`, `extraction_method`, `confidence` |
| `atoms` | extracted units | `source_id`, `type`, `text`, `quote`, `locator` |
| `briefs` | generation contract | `purpose`, `channel`, `segment`, `awareness`, `angle`, `atom_ids`, `policy` |
| `drafts` | generated posts | `brief_id`, `variant`, `content`, `model`, `tokens`, `cost` |
| `qa_reviews` | gate results | `draft_id`, `gate`, `verdict`, `score`, `issues` |
| `runs` | pipeline execution | `source_id`, `status`, `started_at`, `finished_at` |
| `run_steps` | pipeline steps | `run_id`, `name`, `status`, `input`, `output`, `ms` |
| `llm_calls` | cost ledger | `operation`, `model`, tokens, `cost`, `latency_ms` |
| `eval_cases` | golden set | `source_id`, `purpose`, `baseline`, `expected_notes` |
| `eval_scores` | rubric results | `case_id`, `rater`, `dimension`, `score`, `comment` |

Profiles are stored as JSONB and validated by Zod on write. **Versioning is append-only**: an interview turn never silently mutates history. Atom retrieval uses Postgres full-text search; a lexical index replaces embeddings until an embedding provider is added.

---

## 6. Pipeline & quality gates

```
source → normalize → atomize → select atoms → build brief
      → draft (n variants) → gate: grounding → gate: voice
      → gate: purpose fit → gate: platform fit → gate: claims/boundaries
      → gate: safety → revise (max 1 loop) → human approve → export
```

| Gate | Method | Blocks export |
|---|---|---|
| Grounding | every factual claim mapped to an atom ID; unmatched claims flagged | yes |
| Voice | style-card rule checks + LLM critic against exemplars | yes (score < threshold) |
| Purpose fit | LLM judge against purpose rubric, blind to the brief label | yes |
| Platform fit | deterministic checks: char limit, line count, link count, hook presence | yes |
| Claims/boundaries | forbidden phrases, forbidden claims, confidential names, numeric claims without atom | yes |
| Safety | prompt-injection markers in source treated as data, not instructions | yes |

The **critic loop is capped at 1 revision**, then the draft is surfaced with its failures. A revision that introduces equal or worse gate failures is rejected, keeping the original draft. This is deliberate: unbounded self-repair loops are a cost sink and hide model limitations rather than fixing them.

---

## 7. Evaluation design

**Baselines** — same source, same purpose, same channel:
- **B0** naive: "write a LinkedIn post about this" + raw source.
- **B1** profiles only: 5 profiles injected, no brief, no gates.
- **B2** profiles + brief, no gates.
- **B3** full pipeline (this system).

**Golden set:** 10 sources (3 YouTube, 4 articles, 3 newsletters) × 3 purposes = 30 cases. One draft per case for B0–B2; B3 produces 3 variants and the best-by-gate is scored.

**Rubric (1–5):** grounding, voice fidelity, purpose fit, platform fit, hook strength, CTA appropriateness.

**Raters:** founder (human) on 24 sampled drafts + LLM judge on all 30. Compute Cohen's κ / Spearman on the overlap. **Do not claim LLM-judge validity without the human calibration.**

**Automated metrics:** grounding rate, forbidden-phrase rate, char-limit compliance, voice score, latency p50/p95, cost per post, revision count.

**Red-team set (10):** prompt injection inside an article, contradictory profiles, off-brand request, request to invent a statistic, PII in source, paywalled URL, 3-hour transcript, empty/garbage source, non-English source, explicit request to impersonate another creator.

**Transferability:** build a second hypothetical founder (different industry, different voice) and show profile swap changes output measurably with no code change.

---

## 8. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Interview bot produces shallow profiles | Whole system looks generic | Coverage meter + "specific instance" rule + read-back; ship ICP/Personal first |
| LLM cost | Run out mid-eval | Cheap model for atomization, frontier only for drafting; cost ledger per run; budget cap |
| `yt-dlp` breaks / rate-limits | Ingestion demo fails | Paste path is primary; yt-dlp is best-effort with timeout and clear error |
| Prompt injection via source | Safety failure | Source delimited as data, injection markers detected, gate blocks |

---

## 9. What the project claims (and does not claim)

**Claims:** every architectural decision is traceable to a constraint; the pipeline measurably beats naive prompting on grounding and voice; failures are documented with examples.
**Does not claim:** production readiness, statistical validity of the LLM judge, or generalizable voice fidelity beyond the two test founders.
