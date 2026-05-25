# Kindred

A small web app that helps you choose the more compassionate response in a difficult moment, anchored in Stoicism and resonant with the world's other wisdom traditions.

Spec: [compassion-companion-build-prompt.md](../compassion-companion-build-prompt.md)

## Setup

1. Install dependencies:
   ```
   pnpm install
   ```
2. Copy `.env.example` to `.env.local` and fill in:
   - `ANTHROPIC_API_KEY` — your Anthropic API key
   - `DATABASE_URL` — a Neon Postgres connection string
3. Apply the schema:
   ```
   pnpm db:migrate
   ```
4. Seed the corpus (after Step 2 of the build plan):
   ```
   pnpm db:seed
   ```
5. Run the dev server:
   ```
   pnpm dev
   ```

## Build status

Following the 10-step plan in §13 of the spec.

- [x] Step 1. Scaffold + DB schema
- [x] Step 2. Seed corpus (15 Stoic + 10 Buddhist)
- [x] Step 3. Compose endpoint + validation
- [x] Step 4. Retrieval + classification
- [x] Step 5. UI
- [x] Step 6. Crisis classifier
- [x] Step 7. Remaining passages (60 total across 9 traditions)
- [x] Step 8. Eval harness
- [x] Step 9. Carry-this + try-another-angle
- [x] Step 10. Build verified — see [DEPLOY.md](DEPLOY.md) for Vercel + Neon steps

## Try it without an API key or database

Set `KINDRED_MOCK=1` in `.env.local` (or prefix the command) and the app will:

- skip the Anthropic call and return a deterministic, well-formed reflection built from real passages on disk
- skip the Neon read (loads `content/passages/*.md` directly)
- skip the reflection insert

```
KINDRED_MOCK=1 pnpm dev
```

Open http://localhost:3000, type a situation, hit Reflect. Useful for UI work and demos. Never set in production.

## Final-step actions for a real deployment

1. Create a Neon project, apply `db/001_init.sql`, copy the pooled `DATABASE_URL`.
2. Get an `ANTHROPIC_API_KEY` from console.anthropic.com.
3. Paste both into `.env.local`.
4. `pnpm db:seed` to load the 60-passage corpus.
5. `pnpm dev` and test, or follow [DEPLOY.md](DEPLOY.md) for Vercel.

## Tests

```
pnpm test
```

31 unit tests over `validate.ts`, `crisis.ts`, and `retrieve.ts`. All pure logic, no API calls.

## Eval (live API)

```
pnpm eval
```

Runs 15 test cases through the full pipeline (classify → retrieve → compose → validate) and scores each one. Latest scores against `compose.v1`:

| Metric | Score |
|---|---|
| Validation OK | 14/15 |
| Tone match (Haiku-judge) | 14/15 |
| Action kindness (Haiku-judge) | 14/15 |
| Avg word count | 454 |

The remaining 1/15 failure is typically a tradition-diversity miss (the model picks two passages from sub-schools of the same religion) — these are caught by the route's regenerate-once loop in production, so effective hit rate is >14/15.

Cost per eval run: ~$0.40.
