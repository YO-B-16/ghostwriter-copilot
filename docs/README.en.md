# Ghostwriter Copilot

A context-driven system that turns long-form sources (YouTube transcripts, articles, newsletters) into **LinkedIn and X posts written in a founder's voice**, routed by purpose: **attract, nurture, or convert** the ideal client profile.

This is a generative-AI engineering project, not a prompt wrapper. The interesting part is not the model call — it is the context architecture, the purpose policy, the provenance chain, and the evaluation harness around it.

> **Status:** end-to-end pipeline and conversational layer work. Profiles → sources → atoms → brief → draft → gates, plus a copilot with an interview mode and a create mode. Deployment configs and the evaluation harness are in place; human calibration of the LLM judge is the next step.

---

## Screenshots

| Copilot interview (builds a profile one question at a time) | Generation run with gate verdicts |
|---|---|
| ![Copilot interview](screenshots/copilot-interview.png) | ![Generation run](screenshots/run.png) |
| **Source atoms with provenance** | **Context profile viewer** |
| ![Source atoms](screenshots/source.png) | ![Context profile](screenshots/profile.png) |

---

## Why this exists

Most "AI ghostwriting" tools fail in predictable ways:

1. They pass a raw transcript to a model and hope.
2. They have no durable model of the founder, the audience, or the offer.
3. They cannot distinguish a post meant to *attract* from one meant to *convert*.
4. They claim the voice is right without measuring it.

This system is built around the opposite assumptions:

- **Profiles before prompts.** Five validated JSON profiles are the context layer: Business Context, Brand Voice, Marketing Strategy, Ideal Client Profile, Personal Profile.
- **Briefs before drafts.** Generation starts from a structured `PostBrief` (purpose, channel, awareness level, angle, claim, proof, CTA policy), not from an adjective in a prompt.
- **Atoms before prose.** Sources are decomposed into stories, claims, statistics, frameworks and objections, each with a locator back to the source. Posts cite atoms; uninvented facts are impossible to hide.
- **Gates before publish.** Grounding, voice, purpose fit, platform fit, claims/boundaries and safety each return a verdict. A failure blocks export.
- **Baselines before claims.** The system is evaluated against naive prompting, profiles-only, and profiles-plus-brief. If it does not win, the numbers say so.

---

## Architecture

```
Long-form source ──► normalize ──► atomize ──► select
                                                │
Five context profiles ──────────────────────────┤
                                                ▼
                                          PostBrief (Zod)
                                                │
                                                ▼
                                   draft ──► gates ──► revise
                                                │
                                                ▼
                                       human approval ──► export
```

Single TypeScript application (Next.js 15 + Postgres). See [`docs/00-scope-and-architecture.md`](00-scope-and-architecture.md) for the full rationale, scope decisions, data model, and risk register.

### Why one stack instead of Next.js + FastAPI

Two toolchains and two deploy targets is the most common way a solo project loses a week. The only Python-specific needs are `yt-dlp` (a binary, invoked server-side) and `trafilatura` (replaced by `@mozilla/readability`). The trade-off is no Python ML ecosystem for evaluation; the harness is API calls plus TypeScript.

### Retrieval is lexical, not vector

The current provider (DeepSeek) exposes no embeddings endpoint. Atom retrieval therefore uses Postgres full-text search, and voice fidelity uses a style card plus an LLM critic instead of cosine similarity. The provider interface is isolated in `src/lib/ai/provider.ts`; adding an embedding provider later does not change the schema.

---

## Context profiles

The five profiles are defined in depth under [`docs/context-profiles/`](context-profiles/):

- [`03-business-context.md`](context-profiles/03-business-context.md) — offers, positioning, proof with claim permission, economics, constraints.
- [`04-brand-voice.md`](context-profiles/04-brand-voice.md) — reader relationship, registers, language rules, rhetoric, anti-voice, QA rubric.
- [`05-marketing-strategy.md`](context-profiles/05-marketing-strategy.md) — market thesis, segments, offer fit, pillars, CTA ladder, guardrails.
- [`01-icp-profile.md`](context-profiles/01-icp-profile.md) — 14 sections, evidence tagging, objection-to-proof mapping, anti-ICP.
- [`02-personal-profile.md`](context-profiles/02-personal-profile.md) — stance, voice card, story bank, contradictions, boundaries.

Profiles are viewed in a human-readable layout or as raw JSON (`/profiles/:type`). The readable view is frontend-only and follows the canonical section order, so `jsonb` key ordering never leaks into the UI.

Each profile:

- is validated by Zod on write (`src/lib/schemas/profiles.ts`);
- is append-only versioned (`profiles` + `profile_versions`);
- scores its own completeness (`src/lib/profiles/completeness.ts`);
- cannot be activated below 80% coverage;
- keeps `null` for unknowns rather than inventing a plausible value.

---

## Quick start

```bash
# 1. Install
npm install

# 2. Configure
cp .env.example .env
npm run hash-password -- "your-password"   # paste into APP_PASSWORD_HASH
openssl rand -base64 48                     # paste into AUTH_SECRET

# 3. Database
docker compose up -d db
npm run db:push
npm run db:seed        # optional: five profiles for a hypothetical founder

# 4. Run
npm run dev
```

Open <http://localhost:3000> and sign in.

### With the full Docker image (includes `yt-dlp`)

```bash
docker compose up --build
```

---

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Next.js dev server (Turbopack) |
| `npm run build` | Production build (standalone output) |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit suite |
| `npm run db:generate` | Generate a SQL migration from the schema |
| `npm run db:migrate` | Apply migrations |
| `npm run db:push` | Push schema directly (development only) |
| `npm run db:studio` | Drizzle Studio |
| `npm run db:seed` | Seed the five profiles for the demo founder (`-- --force` to overwrite) |
| `npm run hash-password -- "…"` | Produce `APP_PASSWORD_HASH` |

---

## Copilot (chat + interview)

`/chat` hosts two modes on one conversation model.

**Interview** builds one context profile from zero.

- One question at a time, grounded in the section guide (`src/lib/interview/state.ts`).
- The model saves what it learns with a `save_profile_section` tool call. Sections are merged field by field, never replaced wholesale.
- A **field contract** (`src/lib/interview/fields.ts`) lists the exact top-level fields per section. A save that uses invented keys (`offers.offers` instead of `offers.ladder`) is rejected and returned to the model with the expected names. Without this, the interview produced profiles the renderers could not read.
- Coverage is recomputed after every save and shown live. At 80% the interviewer reads the profile back for corrections; activation remains a human action.
- **The user controls when to stop.** "I've said enough — build the profile" runs a finalisation pass: it saves every remaining fact from the conversation, records what is still unknown, and summarises the profile. The session is then marked complete.
- Unknowns are stored as open questions rather than invented values.

**Create** is the generation copilot.

- Lists sources with atom counts.
- Asks for source, purpose and channel.
- Runs the full pipeline and returns the brief, the posts and every gate verdict. It never rewrites a post by hand.

Conversation history replays only user and assistant text; tool traffic is stored for audit but never re-sent, which avoids malformed tool-call sequences after truncation.

Endpoints: `POST /api/chat/sessions`, `GET /api/chat/sessions/:id`, `POST /api/chat/sessions/:id/messages`.

## Generation API

`POST /api/generate` with `{ sourceId, purpose, channel, variants }`.

The request runs the full pipeline:

1. **Brief** — the model fills a `PostBrief` (angle, core claim, audience stage, CTA, proof atom IDs) under the purpose policy. Deterministic post-checks enforce the CTA allow-list, the awareness band for the purpose, and that every proof ID belongs to the source.
2. **Draft** — one call produces N variants. Each variant declares its factual claims and the atom IDs supporting them.
3. **Gates**:
   - `platform_fit` — deterministic character, hook, hashtag and link checks.
   - `grounding` — every declared claim must cite an atom from this source; uncited claims fail unless they are offer statements supported by the business profile. Quoted text must appear verbatim in the source or an atom.
   - `claims_and_boundaries` — forbidden phrases and claims, plus numbers that appear in neither the source nor the business profile. For **convert** posts, the draft must mention a real offer and any price must match the business profile.
   - `safety` — prompt-injection markers in the output.
   - `voice` — deterministic brand rules (hashtags, emoji) merged with an LLM voice score.
   - `purpose_fit` — LLM score against the purpose policy.
4. **Revision** — if any gate fails, one targeted revision is attempted with all gate issues. A failed revision never discards a valid draft; unresolved failures are returned and displayed.

Every model call is written to `llm_calls` (operation, model, prompt/completion/reasoning tokens, cost, latency). The cost ledger is intentionally separate from drafts so extraction and judging costs are visible too.

**Known limitation:** the judge is the same model family that produced the draft. Its scores are a screening signal, not a measurement. The evaluation milestone calibrates them against human ratings.

## Evaluation harness

```bash
npm run eval -- --purpose=attract --baselines=b0_naive,b1_profiles,b2_brief,b3_full --limit=1
```

Baselines, same source and purpose:

- **B0 naive** — "Write a LinkedIn post about this source."
- **B1 profiles** — five profiles injected, no brief.
- **B2 brief** — profiles plus the structured `PostBrief`, no gates.
- **B3 full** — the complete pipeline with gates and one revision.

Each output is scored 0–5 on grounding, voice, purpose fit, platform fit, hook and CTA, then stored in `eval_cases` / `eval_scores` under a batch. `/evaluation` shows the latest batch.

Two fairness rules matter: the judge sees the **full source**, not an excerpt, and it sees the ICP and business context so a legitimate bridge from the source to the audience is not penalised. The first harness version violated both and produced a misleading result; the fix is recorded because it is exactly the kind of measurement error the evaluation has to surface.

**Single-case results are illustrative, not evidence.** Meaningful validation needs ≥10 sources × 3 purposes and a human-rated sample to calibrate the judge.

## Source API

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/sources` | List stored sources |
| `POST` | `/api/sources` | Ingest `{ mode: "paste" \| "url" \| "youtube", text?, url?, title? }` |
| `GET` | `/api/sources/:id` | Source plus atom count |
| `GET` | `/api/sources/:id/atoms` | Atoms for a source |
| `POST` | `/api/sources/:id/atoms` | Extract or re-extract atoms |

Ingestion guarantees:

- **Paste** is the reliable path and always available.
- **URL** uses Readability with a 3 MB cap, a 15 s timeout, manual redirect handling, and an SSRF guard that rejects private IPs and local hostnames. Paywalls and JS-rendered pages fail visibly and suggest paste.
- **YouTube** reads caption tracks with `yt-dlp`, one language at a time (90 s per attempt). Audio is never downloaded or transcribed. YouTube rate-limits repeated downloads; the failure is surfaced as a retry-later message with a paste fallback.
- Every source stores `extractionMethod`, `extractionConfidence`, a SHA-256 content hash for duplicate detection, and a word count.

Atom extraction chunks long sources, asks the cheap model for typed atoms, deduplicates them, and stores a `chunk@offset` locator. Re-extraction replaces the previous set for that source.

## Provider notes (DeepSeek V4)

- DeepSeek V4 is a reasoning model: it emits `reasoning_content` before the answer. With a 3,000-token cap on a large chunk, the entire budget can be spent reasoning, producing an empty completion.
- The adapter therefore sends `thinking: {"type": "disabled"}` for mechanical work (atom extraction, deterministic checks) and leaves thinking enabled for drafting and critique.
- Set `LLM_SUPPORTS_THINKING=false` when switching to a provider that rejects the field.
- `deepseek-chat` is currently aliased to `deepseek-flash`; the project pins explicit IDs (`deepseek-v4-pro`, `deepseek-flash`).
- Atom extraction validates each atom individually. A single malformed item cannot invalidate a chunk.

## Post review (edit, re-check, revise, approve)

Generation is not a dead end. Each draft opens in a review surface (`/runs/:id`) with:

- the post in an **editable** text area,
- all six gate verdicts and their issues,
- **checkboxes to select which issues to fix**,
- **Save edit & re-check** (creates a revision and re-runs the gates, no regeneration),
- **Revise selected** (one targeted LLM revision using only the chosen issues),
- **Approve** / remove approval,
- the full revision history.

Editing clears the claim mapping, so grounding may warn until the post is revised or knowingly approved. Approvals are stored on the draft (`status`, `approved_at`).

## Model provider (bring your own)

`/settings` lets an operator switch provider without redeploying:

- any **OpenAI-compatible** base URL (DeepSeek, OpenAI, OpenRouter, Ollama, LM Studio, vLLM),
- strong and cheap models,
- whether the provider supports the `thinking` field.

Costs are estimated from a built-in price table (`src/lib/ai/pricing.ts`); pricing is a property of the model, not an operator preference. Unknown models are recorded as `costKnown: false` with a cost of 0.

The API key is encrypted with **AES-256-GCM** using a key derived from `AUTH_SECRET`, stored in `app_settings`, and never returned by the API. A "Test connection" button performs a live call with the unsaved form values. Rotating `AUTH_SECRET` invalidates stored keys.

For local models inside Docker, use `http://host.docker.internal:11434/v1`, not `localhost`.

## Profile API

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/profiles` | List profiles with status and completeness |
| `GET` | `/api/profiles/:type` | One profile plus its completeness report |
| `PUT` | `/api/profiles/:type` | Validate, score, version, and save |
| `POST` | `/api/profiles/:type/activate` | Activate if coverage ≥ 80% |

`type` is one of `business_context`, `brand_voice`, `marketing_strategy`, `icp_profile`, `personal_profile`.

Unknown fields are preserved, empty values count as missing, and every save appends a row to `profile_versions`. Editing an active profile below 80% returns it to `draft`.

## Voice corpus (real posts)

`/voice` turns a person's real published posts into voice rules:

- paste 3–20 posts, separated by `---`;
- **Derive voice** extracts rhythm, openings, closings, signature phrases, banned phrases, emoji and hashtag policy, then merges them into the Personal and Brand profiles;
- up to four samples are injected into every draft as **voice exemplars** — context to match, never content to reuse.

Samples are scoped to the active identity. Only use content you own or have explicit permission to use. Creating a non-synthetic identity requires an ownership attestation in the UI and in the API.

## Test personas

Two synthetic founders are available for testing and transferability:

- **Daniel Okafor / Northline Systems** — operations consultant, the default seed.
- **Marcus Vale / Vantage Labs** — acquisition operator, a deliberately different voice, ICP and offer.

Identities are managed in the UI: the header switcher changes the active identity, and `/identities` creates new ones (blank, or copied from a persona). Each identity has its own five profiles, sources, atoms, runs and interviews. The CLI remains available:

```bash
npm run persona -- --list
npm run persona -- marcus_vale
npm run db:seed -- --force   # restore Daniel
```

A reference fixture built from public material is also available:

```bash
npm run hormozi:fixture   # Alex Hormozi / Acquisition.com
npm run hormozi:sources   # public YouTube transcripts + Acquisition.com page
npm run hormozi:voice -- --analyze   # real posts and derived voice
```

Private financials are left empty rather than invented. See [`docs/personas.md`](personas.md).

## Deployment

Single Docker image (Next.js standalone + `yt-dlp`) + one Postgres database. Railway is the recommended target; Fly.io is documented as an alternative. Vercel is excluded because serverless functions cannot host the `yt-dlp` binary and impose timeouts the pipeline would hit.

See [`DEPLOY.md`](../DEPLOY.md) for the full runbook: environment variables, Railway/Fly commands, migration step, smoke test, manual walkthrough and operational limits.

Migrations are an explicit release step (`npm run db:migrate` against the deployed database), not a container side effect.

## Repository layout

```
src/
  app/                 routes and UI
  components/          shared UI
  db/                  Drizzle schema and client
  lib/
    ai/                provider adapter (OpenAI-compatible)
    auth/              scrypt hashing, JWT session
    pipeline/          step definitions and gate types
    policy/            purpose and channel policy (pure, tested)
    profiles/          completeness scoring and persistence
    schemas/           Zod contracts
  middleware.ts        auth gate for app routes
docs/                  scope, architecture, context-profile frameworks, screenshots
drizzle/               generated SQL migrations
scripts/               migration and password utilities
```

---

## Testing

- Unit tests cover the policy layer, profile validation, completeness scoring, password hashing, ingestion, and JSON extraction. These are the parts where a silent bug is most expensive.
- The pipeline and gates are exercised end-to-end through the evaluation harness and the in-app run inspector.
- Evaluation is designed as a baseline comparison, not a vibe check: B0 naive → B1 profiles → B2 + brief → B3 + gates, with a human-rated sample to calibrate the LLM judge.

---

## Known limitations (deliberate)

- Single-operator; no multi-tenancy.
- No auto-publishing to LinkedIn or X.
- Text input only; no audio transcription or inbox ingestion.
- No model fine-tuning; voice is produced by context and retrieval.
- Synchronous pipeline; no queue, so a crash loses in-flight work (steps are persisted, so the failure is inspectable, not resumable).
- Lexical retrieval only until an embedding provider is added.

These are deliberate scope decisions, documented rather than hidden.

---

## License

MIT. See [`LICENSE`](../LICENSE).
