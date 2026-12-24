# Context Profiles

Five profiles are injected into every generation run. They are the context layer of the system: without them, generation is a generic prompt.

| # | Profile | Answers | Primary consumer |
|---|---|---|---|
| 1 | [Business Context](./03-business-context.md) | What can the business truthfully claim and sell? | Claims, offers, proof, disqualification |
| 2 | [Brand Voice](./04-brand-voice.md) | Who is the brand to the reader, and how does it argue? | Tone, rhetoric, formatting, voice gate |
| 3 | [Marketing Strategy](./05-marketing-strategy.md) | What to say, to whom, at which stage, with which next step? | Purpose routing, pillars, CTA ladder |
| 4 | [Ideal Client Profile](./01-icp-profile.md) | Who is the reader, what do they believe, fear, and demand as proof? | Hooks, objections, language, transformation |
| 5 | [Personal Profile](./02-personal-profile.md) | How does the founder think and sound? | Stance, voice card, story bank, boundaries |

## Design rules

1. **`null` over invention.** An unknown field stays empty and is listed in `open_questions`. The generator refuses to make claims sourced only from empty fields.
2. **Evidence tagging.** `observed` > `inferred` > `assumed`. Low-confidence fields cannot drive hard claims.
3. **Append-only versioning.** Every save writes a new row to `profile_versions`. History is never rewritten.
4. **Completeness is computed, not asserted.** A profile below 80% cannot be activated.
5. **Compact rendering.** Profiles are never dumped raw into a prompt. Each has a rendering contract with a token budget.
6. **Precedence is explicit.** For founder-authored posts, the Personal voice wins over the Brand voice. The rule is a field, not a convention.

## Engineering contract

- Zod schemas: `src/lib/schemas/profiles.ts`
- Completeness scoring: `src/lib/profiles/completeness.ts`
- Persistence and versioning: `src/lib/profiles/service.ts`
- Visual inspection and JSON editing: `/profiles`
