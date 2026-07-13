"use client";

import { useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { X } from "lucide-react";
import { IngredientSearch } from "@/components/ingredient-search";
import { NutritionFacts } from "@/components/nutrition-facts";
import { computeRecipeNutrition } from "@/lib/nutrition/calculate";
import type { Ingredient } from "@/lib/nutrition/types";
import { saveRecipe, type RecipeInput } from "@/app/(app)/recipes/actions";

interface IngredientRow {
  ingredient: Ingredient;
  quantity_grams: string;
  unit_label: string;
}

export interface RecipeFormInitial {
  id: string;
  name: string;
  description: string;
  instructions: string;
  servings: number;
  prep_time_minutes: number | null;
  rows: { ingredient: Ingredient; quantity_grams: number; unit_label: string }[];
}

export function RecipeForm({ initial }: { initial?: RecipeFormInitial }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [instructions, setInstructions] = useState(initial?.instructions ?? "");
  const [servings, setServings] = useState(String(initial?.servings ?? 4));
  const [prepTime, setPrepTime] = useState(
    initial?.prep_time_minutes != null ? String(initial.prep_time_minutes) : ""
  );
  const [rows, setRows] = useState<IngredientRow[]>(
    initial?.rows.map((r) => ({
      ingredient: r.ingredient,
      quantity_grams: String(r.quantity_grams),
      unit_label: r.unit_label,
    })) ?? []
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const servingsNum = Number(servings);

  const preview = useMemo(() => {
    const valid = rows.filter((r) => Number(r.quantity_grams) > 0);
    if (valid.length === 0 || !(servingsNum > 0)) return null;
    return computeRecipeNutrition(
      valid.map((r) => ({
        per100g: r.ingredient.nutrients,
        quantityGrams: Number(r.quantity_grams),
      })),
      servingsNum
    );
  }, [rows, servingsNum]);

  function addIngredient(ingredient: Ingredient) {
    setRows((prev) => {
      if (prev.some((r) => r.ingredient.id === ingredient.id)) return prev;
      const defaultGrams = ingredient.serving_size ?? 100;
      return [
        ...prev,
        {
          ingredient,
          quantity_grams: String(defaultGrams),
          unit_label: ingredient.household_serving ?? "",
        },
      ];
    });
  }

  function updateRow(index: number, patch: Partial<IngredientRow>) {
    setRows((prev) =>
      prev.map((r, i) => (i === index ? { ...r, ...patch } : r))
    );
  }

  function removeRow(index: number) {
    setRows((prev) => prev.filter((_, i) => i !== index));
  }

  function submit() {
    setError(null);

    const payload: RecipeInput = {
      id: initial?.id,
      name,
      description: description || undefined,
      instructions: instructions || undefined,
      servings: servingsNum,
      prep_time_minutes: prepTime === "" ? null : Number(prepTime),
      ingredients: rows.map((r) => ({
        ingredient_id: r.ingredient.id,
        quantity_grams: Number(r.quantity_grams),
        unit_label: r.unit_label || undefined,
      })),
    };

    if (!payload.name.trim()) return setError("Give the recipe a name.");
    if (!(payload.servings > 0)) return setError("Servings must be above 0.");
    if (payload.ingredients.length === 0)
      return setError("Add at least one ingredient.");
    if (payload.ingredients.some((i) => !(i.quantity_grams > 0)))
      return setError("Every ingredient needs an amount in grams.");

    startTransition(async () => {
      const result = await saveRecipe(payload);
      // saveRecipe redirects on success, so a return value is always an error.
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Recipe details</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Sweet Potato & Lentil Mash"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">Description (optional)</Label>
              <Input
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="A one-line summary"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="servings">Servings</Label>
                <Input
                  id="servings"
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={servings}
                  onChange={(e) => setServings(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="prep">Prep time (min, optional)</Label>
                <Input
                  id="prep"
                  type="number"
                  min="0"
                  value={prepTime}
                  onChange={(e) => setPrepTime(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="instructions">Instructions (optional)</Label>
              <Textarea
                id="instructions"
                rows={5}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder={"1. Steam the sweet potato…\n2. Mash with lentils…"}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ingredients</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <IngredientSearch onSelect={addIngredient} />

            {rows.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Search above to add ingredients. Amounts are in grams — check
                the package or a kitchen scale.
              </p>
            ) : (
              <ul className="grid gap-3">
                {rows.map((row, i) => (
                  <li
                    key={row.ingredient.id}
                    className="grid grid-cols-[1fr_110px_140px_auto] items-center gap-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {row.ingredient.name}
                      </p>
                      {row.ingredient.household_serving && (
                        <p className="text-xs text-muted-foreground">
                          {row.ingredient.household_serving}
                          {row.ingredient.serving_size
                            ? ` = ${row.ingredient.serving_size}${row.ingredient.serving_size_unit ?? "g"}`
                            : ""}
                        </p>
                      )}
                    </div>
                    <div className="relative">
                      <Input
                        type="number"
                        min="1"
                        value={row.quantity_grams}
                        onChange={(e) =>
                          updateRow(i, { quantity_grams: e.target.value })
                        }
                        aria-label={`Grams of ${row.ingredient.name}`}
                        className="pr-7"
                      />
                      <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                        g
                      </span>
                    </div>
                    <Input
                      value={row.unit_label}
                      onChange={(e) =>
                        updateRow(i, { unit_label: e.target.value })
                      }
                      placeholder="Label (e.g. 1 cup)"
                      aria-label={`Display label for ${row.ingredient.name}`}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeRow(i)}
                      aria-label={`Remove ${row.ingredient.name}`}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        <div className="flex gap-2">
          <Button onClick={submit} disabled={pending}>
            {pending ? "Saving…" : initial ? "Save changes" : "Create recipe"}
          </Button>
        </div>
      </div>

      <div className="lg:sticky lg:top-20 lg:self-start">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Nutrition preview</CardTitle>
          </CardHeader>
          <CardContent>
            {preview ? (
              <NutritionFacts nutrients={preview} />
            ) : (
              <p className="text-sm text-muted-foreground">
                Add ingredients and servings to see per-serving nutrition.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
