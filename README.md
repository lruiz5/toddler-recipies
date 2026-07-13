# Little Bites — Toddler Recipes & Nutrition Tracker

Create and store toddler recipes with computed nutrition facts, log meals, and
track daily nutrient intake against official DRI targets for ages 1-3 / 4-8.

**Stack:** Next.js 16 (App Router) · Tailwind v4 + shadcn/ui · Supabase
(Postgres + Auth) · USDA FoodData Central for ingredient nutrition data.

## One-time setup

1. **Supabase project** — create one at [supabase.com](https://supabase.com)
   (free tier works). In the SQL Editor, paste and run
   [`supabase/migrations/00001_init.sql`](supabase/migrations/00001_init.sql).
2. **USDA FDC API key** — get a free key instantly at
   [api.data.gov/signup](https://api.data.gov/signup/).
3. **Environment** — copy `.env.local.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     (Supabase dashboard → Settings → API)
   - `FDC_API_KEY`
4. *(Optional)* In Supabase → Authentication → Providers → Email, disable
   "Confirm email" to skip the confirmation-link step during development.

## Run

```bash
npm install
npm run dev
```

Then: create an account at `/login` → set your child's name & birthdate in
**Settings** → build a recipe in **Recipes → New recipe** (ingredient search is
live USDA data; amounts are in grams) → log it as eaten → watch the
**Dashboard** fill in daily-value progress.

## How nutrition works

- Ingredients picked from USDA FoodData Central are cached into the shared
  `ingredients` table (public-domain data, per-100 g nutrients).
- A recipe's per-serving nutrition is computed server-side on save and stored
  on the recipe row.
- The dashboard sums the day's logged meals and compares against NASEM/IOM
  Dietary Reference Intakes (`src/lib/nutrition/dv-reference.ts`) using the
  child's age band: **1-3** or **4-8** (there is no official 1-5 band).
  Sodium is tracked as a *limit* (CDRR); everything else as a goal (RDA/AI).
- Calorie targets are rough EER midpoints, labeled as estimates.

> Not medical advice — targets are population reference values. Talk to your
> pediatrician about your child's specific needs.

## License

Proprietary — all rights reserved. Not open source; see [LICENSE](LICENSE).

## MVP simplifications

- Ingredient amounts are entered in grams (the optional label field is
  display-only) — no volumetric unit conversion yet.
- Single child profile in the UI; the schema already supports multiple.
- No photos, allergen tags, or trend charts yet (deferred from v1 scope).
