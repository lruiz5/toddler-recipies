@AGENTS.md

# Little Bites — Toddler Recipes & Nutrition Tracker

Web app to create/store toddler recipes with computed nutrition facts, log
meals, and track daily intake vs. official DRI targets by age band (1-3 / 4-8).
Modeled on the Solid Starts / First Foods vibe: recipe-site look for browsing,
dashboard for daily tracking. Long-term goal: an Expo mobile app on the same
Supabase backend.

## Stack

- Next.js 16 (App Router, `src/` dir, Turbopack) · React 19 · TypeScript
- Tailwind v4 + shadcn/ui (**Base UI generation, not Radix** — see Gotchas)
- Supabase: Postgres + Auth via `@supabase/ssr` (session refresh in
  `src/proxy.ts` — Next 16's rename of middleware)
- USDA FoodData Central API for ingredient nutrition (server-side only,
  key in `FDC_API_KEY`)
- zod v4 for validation; plain controlled state for forms
  (react-hook-form is installed but unused)

## Commands

```bash
npm run dev    # dev server on :3000
npm run build  # production build (also typechecks)
npm run lint   # eslint
npx tsc --noEmit
```

Env: `.env.local` needs `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_ANON_KEY`, `FDC_API_KEY` (template in
`.env.local.example`).

## Architecture

- `supabase/migrations/00001_init.sql` — full schema + RLS. Tables:
  `children`, `ingredients` (shared USDA cache, per-100g nutrients jsonb),
  `recipes` (stores `computed_nutrition_per_serving` snapshot),
  `recipe_ingredients`, `meal_logs`.
- `src/lib/nutrition/` — `types.ts` (canonical nutrient keys),
  `dv-reference.ts` (NASEM DRI values, verified against official tables;
  sodium is a CDRR *limit*, calories are an EER *estimate*),
  `calculate.ts` (pure functions, shared client/server).
- `src/lib/fdc/client.ts` — FDC search/detail + nutrient normalization
  (nutrient-number mapping, Atwater fallbacks for Foundation Foods).
- `src/app/api/ingredients/{search,import}/route.ts` — FDC proxy routes;
  import lazily upserts into the `ingredients` cache.
- Recipe nutrition is **recomputed server-side on save**
  (`recipes/actions.ts`) — the client preview is never trusted.
- Quantities are grams-only; `unit_label` is a display string (no volumetric
  conversion yet).

## Gotchas (all hit in practice)

- This shadcn generation wraps **Base UI**: no `asChild` — use
  `render={<Link …/>}`; buttons default to `type="button"`, so form submit
  buttons need explicit `type="submit"`. `nativeButton` is handled centrally
  in `ui/button.tsx`.
- Next 16: `proxy.ts` not `middleware.ts`; `params`/`searchParams` are
  Promises (await them).
- Without generated Supabase types, joined to-one relations infer as arrays —
  pages cast query results to explicit row interfaces.
- The shadcn registry silently skips the `form` component.
- Node via nvm (`source ~/.nvm/nvm.sh`); background dev server: don't
  `pkill -f "next dev"` in the same command that launches it.

## Status (v1 complete, 2026-07-13)

Golden path verified end-to-end in a real browser against live Supabase +
USDA data: signup → child profile → recipe with FDC ingredient search + live
preview → meal logging → dashboard DV meters (correct age band, sodium as
limit) → day navigation. Zero console errors.

## Next steps (v2 backlog, in rough priority order)

1. **Recipe photos** — Supabase Storage bucket + upload in recipe form,
   image on recipe cards/detail (the "recipe site" look).
2. **Allergen tags** — common toddler allergens per recipe, badge on cards,
   filter on the recipes list.
3. **Trend charts** — weekly/monthly nutrient trends on the dashboard
   (Recharts is already installed; follow the dataviz skill conventions
   already used in `dv-meter.tsx`).
4. **Volumetric units** — per-ingredient density table so cups/tbsp convert
   to grams (FDC `foodPortions` data can seed this).
5. **Multi-child UI** — schema already supports it; needs a child switcher
   and per-child dashboard scoping.
6. **Expo mobile app** — same Supabase backend; extract `src/lib/nutrition`
   into a shared package when this starts.
7. Housekeeping: remove unused `react-hook-form`/`@hookform/resolvers`,
   decide on the test account (`lruiz8759+lbtest@gmail.com`) and its data.
