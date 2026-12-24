# Personas and fixtures

## Synthetic personas

| ID | Name | Company | Archetype | Voice |
|---|---|---|---|---|
| `marcus_vale` | Marcus Vale | Vantage Labs | Acquisition operator for agency owners | Numeric, blunt, offer-first |
| — | Daniel Okafor | Northline Systems | Operations consultant (default seed) | Plain, dry, process-first |

```bash
npm run persona -- --list
npm run persona -- marcus_vale
npm run db:seed -- --force   # restore Daniel
```

## Reference fixture: Alex Hormozi

Built from public material: two YouTube transcripts, the Acquisition.com training page, and public business context. Private financials and operations are left empty rather than invented.

```bash
npm run hormozi:fixture   # identity + five profiles
npm run hormozi:sources   # public videos and site, atom extraction
npm run hormozi:voice -- --analyze   # real posts + derived voice
```

The voice corpus contains eight public posts (five X, three LinkedIn). They are used as exemplars in every draft.

The identity is active after the script. Switch with the header. It is scoped like any other identity: its own profiles, sources, atoms, runs and chats.

## Switching and scoping

- Header switcher changes the active identity.
- `/identities` creates identities, blank or copied from a persona.
- `/voice` imports real posts for the active identity, derives a style card, and uses them as exemplars.
- Sources, atoms, runs, chats and evaluations are all scoped by identity.

## Voice corpus

Real posts are the best voice signal. Paste 3–20 samples on `/voice`, click **Derive voice**, and up to four samples are injected into every draft as exemplars.
