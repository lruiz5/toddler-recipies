import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NutritionFacts } from "@/components/nutrition-facts";
import { deleteRecipe, logMeal } from "../actions";
import { todayLocalISO } from "@/lib/dates";
import type { NutrientMap } from "@/lib/nutrition/types";

export default async function RecipeDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;

  const supabase = await createClient();
  const { data: recipe } = await supabase
    .from("recipes")
    .select(
      `id, name, description, instructions, servings, prep_time_minutes,
       computed_nutrition_per_serving,
       recipe_ingredients ( id, quantity_grams, unit_label,
         ingredients ( id, name ) )`
    )
    .eq("id", id)
    .maybeSingle();

  if (!recipe) notFound();

  const nutrition = recipe.computed_nutrition_per_serving as NutrientMap | null;

  // Without generated DB types, supabase-js can't tell this join is to-one.
  interface RecipeIngredientRow {
    id: string;
    quantity_grams: number;
    unit_label: string | null;
    ingredients: { id: string; name: string } | null;
  }
  const recipeIngredients =
    recipe.recipe_ingredients as unknown as RecipeIngredientRow[];

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">{recipe.name}</h1>
          {recipe.description && (
            <p className="mt-1 text-muted-foreground">{recipe.description}</p>
          )}
          <div className="mt-3 flex gap-2">
            <Badge variant="secondary">
              <Users aria-hidden />
              {Number(recipe.servings)} serving
              {Number(recipe.servings) !== 1 ? "s" : ""}
            </Badge>
            {recipe.prep_time_minutes != null && (
              <Badge variant="secondary">
                <Clock aria-hidden />
                {recipe.prep_time_minutes} min prep
              </Badge>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            render={<Link href={`/recipes/${recipe.id}/edit`} />}
          >
            Edit
          </Button>
          <form action={deleteRecipe}>
            <input type="hidden" name="recipe_id" value={recipe.id} />
            <Button type="submit" variant="destructive">
              Delete
            </Button>
          </form>
        </div>
      </div>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Ingredients</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="grid gap-2 text-sm">
                {recipeIngredients.map((ri) => (
                  <li key={ri.id} className="flex items-baseline gap-2">
                    <span>{ri.ingredients?.name}</span>
                    <span
                      className="flex-1 border-b border-dotted border-border"
                      aria-hidden
                    />
                    <span className="shrink-0 text-muted-foreground">
                      {ri.unit_label
                        ? `${ri.unit_label} (${Number(ri.quantity_grams)} g)`
                        : `${Number(ri.quantity_grams)} g`}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {recipe.instructions && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Instructions</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm leading-relaxed">
                  {recipe.instructions}
                </p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Log this meal</CardTitle>
            </CardHeader>
            <CardContent>
              <form action={logMeal} className="flex flex-wrap items-end gap-4">
                <input type="hidden" name="recipe_id" value={recipe.id} />
                <div className="grid gap-2">
                  <Label htmlFor="log-date">Date</Label>
                  <Input
                    id="log-date"
                    type="date"
                    name="date"
                    defaultValue={todayLocalISO()}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="log-servings">Servings eaten</Label>
                  <Input
                    id="log-servings"
                    type="number"
                    name="servings_consumed"
                    step="0.25"
                    min="0.25"
                    defaultValue="1"
                    className="w-28"
                    required
                  />
                </div>
                <Button type="submit">Log meal</Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="lg:sticky lg:top-20 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Nutrition</CardTitle>
            </CardHeader>
            <CardContent>
              {nutrition ? (
                <NutritionFacts nutrients={nutrition} />
              ) : (
                <p className="text-sm text-muted-foreground">
                  No nutrition data.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
