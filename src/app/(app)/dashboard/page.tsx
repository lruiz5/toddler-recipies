import Link from "next/link";
import {
  Beef,
  ChevronLeft,
  ChevronRight,
  Flame,
  Soup,
  UtensilsCrossed,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DvMeter } from "@/components/dv-meter";
import { logMeal, deleteMealLog } from "../recipes/actions";
import {
  sumNutrients,
  multiplyNutrients,
  dvProgress,
} from "@/lib/nutrition/calculate";
import type { NutrientMap } from "@/lib/nutrition/types";
import {
  ageBandForBirthdate,
  ageInYears,
  DV_REFERENCE,
} from "@/lib/nutrition/dv-reference";
import {
  addDaysISO,
  formatDisplayDate,
  isValidISODate,
  todayLocalISO,
} from "@/lib/dates";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const params = await searchParams;
  const date =
    params.date && isValidISODate(params.date) ? params.date : todayLocalISO();
  const isToday = date === todayLocalISO();

  const supabase = await createClient();

  const { data: child } = await supabase
    .from("children")
    .select("id, name, birthdate")
    .order("created_at")
    .limit(1)
    .maybeSingle();

  if (!child) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center py-12 text-center">
          <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <Soup className="size-6" aria-hidden />
          </div>
          <h1 className="mb-1 text-2xl font-semibold">
            Welcome to Little Bites
          </h1>
          <p className="mb-6 text-muted-foreground">
            Set up your child&apos;s profile to start tracking daily nutrition.
          </p>
          <Button render={<Link href="/settings" />}>Set up profile</Button>
        </CardContent>
      </Card>
    );
  }

  const [{ data: logRows }, { data: recipes }] = await Promise.all([
    supabase
      .from("meal_logs")
      .select(
        `id, servings_consumed,
         recipes ( id, name, computed_nutrition_per_serving )`
      )
      .eq("child_id", child.id)
      .eq("logged_date", date)
      .order("created_at"),
    supabase.from("recipes").select("id, name").order("name"),
  ]);

  // Without generated DB types, supabase-js can't tell this join is to-one.
  interface MealLogRow {
    id: string;
    servings_consumed: number;
    recipes: {
      id: string;
      name: string;
      computed_nutrition_per_serving: NutrientMap | null;
    } | null;
  }
  const logs = (logRows ?? []) as unknown as MealLogRow[];

  const intake = sumNutrients(
    logs.map((log) =>
      multiplyNutrients(
        log.recipes?.computed_nutrition_per_serving ?? {},
        Number(log.servings_consumed)
      )
    )
  );

  const band = ageBandForBirthdate(child.birthdate);
  const progress = dvProgress(intake, band);
  const calorieTarget = DV_REFERENCE[band].calories!.value;
  const meters = progress.filter((p) => p.key !== "calories");
  const age = ageInYears(child.birthdate);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">
            {child.name}&apos;s day
          </h1>
          <p className="text-sm text-muted-foreground">
            Age {age} · using DRI targets for ages {band}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous day"
            render={<Link href={`/dashboard?date=${addDaysISO(date, -1)}`} />}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="min-w-44 text-center text-sm font-medium">
            {isToday ? "Today" : formatDisplayDate(date)}
          </span>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next day"
            render={<Link href={`/dashboard?date=${addDaysISO(date, 1)}`} />}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-300">
              <Flame className="size-5" aria-hidden />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Calories</p>
              <p className="text-2xl font-semibold tabular-nums">
                {Math.round(intake.calories ?? 0)}
              </p>
              <p className="text-xs text-muted-foreground">
                of ~{calorieTarget} kcal estimated need
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-900/40 dark:text-rose-300">
              <Beef className="size-5" aria-hidden />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Protein</p>
              <p className="text-2xl font-semibold tabular-nums">
                {(intake.protein_g ?? 0).toFixed(1).replace(/\.0$/, "")}
                <span className="ml-1 text-base font-normal text-muted-foreground">
                  g
                </span>
              </p>
              <p className="text-xs text-muted-foreground">
                of {DV_REFERENCE[band].protein_g!.value} g RDA
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300">
              <UtensilsCrossed className="size-5" aria-hidden />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Meals logged</p>
              <p className="text-2xl font-semibold tabular-nums">
                {logs.length}
              </p>
              <p className="text-xs text-muted-foreground">
                {isToday ? "so far today" : formatDisplayDate(date)}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        {/* DV meters */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Daily nutrition</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-5 sm:grid-cols-2">
              {meters.map((p) => (
                <DvMeter key={p.key} progress={p} />
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="grid content-start gap-6">
          {/* Log a meal */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Log a meal</CardTitle>
            </CardHeader>
            <CardContent>
              {!recipes || recipes.length === 0 ? (
                <div className="text-sm text-muted-foreground">
                  <p className="mb-3">No recipes yet.</p>
                  <Button size="sm" render={<Link href="/recipes/new" />}>
                    Create a recipe
                  </Button>
                </div>
              ) : (
                <form action={logMeal} className="grid gap-3">
                  <input type="hidden" name="date" value={date} />
                  <div className="grid gap-2">
                    <Label htmlFor="recipe">Recipe</Label>
                    <select
                      id="recipe"
                      name="recipe_id"
                      required
                      className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      {recipes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="servings">Servings eaten</Label>
                    <Input
                      id="servings"
                      name="servings_consumed"
                      type="number"
                      step="0.25"
                      min="0.25"
                      defaultValue="1"
                    />
                  </div>
                  <Button type="submit">Log meal</Button>
                </form>
              )}
            </CardContent>
          </Card>

          {/* Meals for the day */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Meals — {isToday ? "today" : formatDisplayDate(date)}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {logs.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nothing logged for this day.
                </p>
              ) : (
                <ul className="grid gap-3">
                  {logs.map((log) => {
                    const n = log.recipes?.computed_nutrition_per_serving ?? {};
                    const kcal =
                      n.calories != null
                        ? Math.round(n.calories * Number(log.servings_consumed))
                        : null;
                    return (
                      <li
                        key={log.id}
                        className="flex items-center justify-between gap-2 text-sm"
                      >
                        <div className="min-w-0">
                          <Link
                            href={`/recipes/${log.recipes?.id}`}
                            className="block truncate font-medium hover:underline"
                          >
                            {log.recipes?.name}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {Number(log.servings_consumed)} serving
                            {Number(log.servings_consumed) !== 1 ? "s" : ""}
                            {kcal != null ? ` · ${kcal} kcal` : ""}
                          </p>
                        </div>
                        <form action={deleteMealLog}>
                          <input type="hidden" name="log_id" value={log.id} />
                          <input type="hidden" name="date" value={date} />
                          <Button
                            type="submit"
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground"
                          >
                            Remove
                          </Button>
                        </form>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
