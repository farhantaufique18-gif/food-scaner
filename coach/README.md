# Food Coach — AI Food & Nutrition Coach (MVP)

Snap a meal → AI identifies each food and portion → nutrition comes from real databases →
calories, macros, **minerals** and **disease-specific alerts** (diabetes, BP, cholesterol, heart,
kidney, fatty liver, gout, PCOS, anemia, osteoporosis) → save to your daily food log.

Next.js 16 (App Router, TypeScript) · Vercel AI Gateway (vision) · USDA FoodData Central ·
Open Food Facts · Postgres **or** private Vercel Blob · email/password auth (httpOnly JWT cookie).

## Where the real services are connected

| What | File | Env vars |
|---|---|---|
| AI photo analysis | `lib/ai/analyze.ts` (schema in `lib/ai/schema.ts`) | `AI_API_KEY` (not needed on Vercel — OIDC), `AI_MODEL` |
| Nutrition database | `lib/nutrition/usda.ts`, `lib/nutrition/openfoodfacts.ts`, priority logic in `lib/nutrition/index.ts` | `NUTRITION_API_KEY` (falls back to USDA `DEMO_KEY`) |
| Database | `lib/db/postgres.ts` (tables in `lib/db/schema.sql.ts`), `lib/db/blob.ts`; chosen in `lib/db/index.ts` | `DATABASE_URL` **or** `BLOB_READ_WRITE_TOKEN` |
| Auth | `lib/auth.ts` | `AUTH_SECRET` |
| Calorie/macro/mineral engine | `lib/engine.ts` | – |
| Disease alerts, better portion, advice | `lib/health.ts` | – |
| **Demo/mock AI (dev only)** | `lib/ai/mock.ts` | `AI_PROVIDER=mock` — ignored in production, results show a DEMO banner |

Nutrition source order: manufacturer label (barcode) → USDA database → AI estimate (always labelled
“AI estimate”). The source of every item is saved with the entry.

## Run locally
```bash
cp .env.example .env.local   # fill AUTH_SECRET + DATABASE_URL (or BLOB token) + AI_API_KEY
npm install
npm run dev
```
Check configuration at `/api/health` (deep check: `/api/health?deep=1&key=$HEALTH_KEY`).

## Deploy (Vercel)
Project root directory: `coach`. Every push to `main` deploys.
To switch from Blob storage to Postgres: Vercel → Project → Storage → connect **Neon** — it adds
`DATABASE_URL` and the tables are created automatically on first use.

All calculations are estimates and not medical advice.
