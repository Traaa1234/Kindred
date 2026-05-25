# Deploying Kindred

## Prerequisites

- A [Neon](https://neon.tech) project with `pgvector` enabled (one click on the Neon dashboard).
- An [Anthropic API key](https://console.anthropic.com).
- A [Vercel](https://vercel.com) account.

## 1. Provision the database

1. Create a new Neon project. Pick the region closest to your Vercel deployment.
2. In the Neon SQL editor, run the contents of `db/001_init.sql` once.
3. Copy the **pooled** connection string from Neon (it ends with `-pooler...`).

## 2. Seed the corpus

Locally:

```
cp .env.example .env.local
# fill in DATABASE_URL and ANTHROPIC_API_KEY
pnpm install
pnpm db:validate-corpus    # verifies all 55 passage files
pnpm db:seed               # upserts passages into Neon
```

Expected output: `Corpus by tradition:` table showing 55 rows across 9 traditions.

## 3. Run locally

```
pnpm dev
```

Visit http://localhost:3000. Type a situation, hit Reflect. Verify:
- A reflection renders with all six section headings.
- Quotes appear in italicized blockquotes with citations.
- "Try another angle" returns a meaningfully different selection.
- "Carry this with me" writes to localStorage (DevTools → Application → Local Storage → `kindred.carry`).
- Typing "I don't see the point anymore" triggers the `## Before anything else` block with 988.

## 4. Run the eval

```
pnpm eval
```

Reviews 15 test cases. Expect ≥ 13/15 validation OK, ≥ 12/15 tone match, ≥ 14/15 action kindness. Iterate the prompt at `prompts/compose.v1.md` if these regress.

## 5. Deploy to Vercel

```
pnpm dlx vercel
```

When prompted:
- Link to a new project named `kindred`.
- Add env vars in the Vercel dashboard:
  - `ANTHROPIC_API_KEY`
  - `DATABASE_URL` (use the Neon pooled URL)
- Deploy with `vercel --prod` once the preview is healthy.

## 6. Phone smoke test

Open the deployed URL on your phone at night with brightness low. The aesthetic target is "a lamp in a quiet room." If anything feels too busy, too fast, or too marketed, fix it.

## Operational notes

- **Cost:** ~$0.01–0.03 per reflection (one Sonnet call ~600–1000 output tokens, one Haiku classify ~50 output tokens). Eval run is ~$0.40.
- **Logging:** Every reflection is written to the `reflections` table with `validation_status` and `validation_notes`. Query that table to spot prompt drift.
- **Iterating the prompt:** Edit `prompts/compose.v1.md`. Re-run `pnpm eval`. If scores hold, bump `COMPOSE_PROMPT_VERSION` in `lib/claude.ts` to `compose.v2` and copy `compose.v1.md` to `compose.v2.md`.
