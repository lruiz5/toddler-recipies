-- Toddler Recipes & Nutrition Tracker — initial schema
-- Run this in the Supabase SQL Editor (or `supabase db push` with the CLI).

-- ===== children =====
-- One row per child. UI is single-child for now, but the model supports many.
create table public.children (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  birthdate date not null,
  created_at timestamptz not null default now()
);

create index children_user_id_idx on public.children (user_id);

alter table public.children enable row level security;

create policy "Users manage their own children"
  on public.children for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ===== ingredients =====
-- Shared cache of USDA FoodData Central foods (public-domain data).
-- `nutrients` is a map of internal nutrient keys -> amount per 100 g.
create table public.ingredients (
  id uuid primary key default gen_random_uuid(),
  fdc_id bigint not null unique,
  name text not null,
  brand_owner text,
  data_type text not null,
  serving_size numeric,
  serving_size_unit text,
  household_serving text,
  nutrients jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.ingredients enable row level security;

create policy "Authenticated users can read ingredients"
  on public.ingredients for select
  to authenticated
  using (true);

create policy "Authenticated users can cache ingredients"
  on public.ingredients for insert
  to authenticated
  with check (true);

-- ===== recipes =====
create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  description text,
  instructions text,
  servings numeric not null check (servings > 0),
  prep_time_minutes integer check (prep_time_minutes >= 0),
  computed_nutrition_per_serving jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index recipes_user_id_idx on public.recipes (user_id);

alter table public.recipes enable row level security;

create policy "Users manage their own recipes"
  on public.recipes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger recipes_set_updated_at
  before update on public.recipes
  for each row execute function public.set_updated_at();

-- ===== recipe_ingredients =====
create table public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  ingredient_id uuid not null references public.ingredients (id),
  quantity_grams numeric not null check (quantity_grams > 0),
  unit_label text
);

create index recipe_ingredients_recipe_id_idx on public.recipe_ingredients (recipe_id);

alter table public.recipe_ingredients enable row level security;

create policy "Users manage ingredients of their own recipes"
  on public.recipe_ingredients for all
  using (
    exists (
      select 1 from public.recipes r
      where r.id = recipe_id and r.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.recipes r
      where r.id = recipe_id and r.user_id = auth.uid()
    )
  );

-- ===== meal_logs =====
create table public.meal_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  child_id uuid not null references public.children (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  logged_date date not null,
  servings_consumed numeric not null check (servings_consumed > 0),
  created_at timestamptz not null default now()
);

create index meal_logs_user_date_idx on public.meal_logs (user_id, logged_date);

alter table public.meal_logs enable row level security;

create policy "Users manage their own meal logs"
  on public.meal_logs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
