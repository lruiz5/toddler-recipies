"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { computeRecipeNutrition } from "@/lib/nutrition/calculate";
import type { NutrientMap } from "@/lib/nutrition/types";
import { isValidISODate } from "@/lib/dates";

const recipeSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Name is required").max(200),
  description: z.string().trim().max(2000).optional(),
  instructions: z.string().trim().max(10000).optional(),
  servings: z.number().positive().max(100),
  prep_time_minutes: z.number().int().min(0).max(60 * 24).nullable().optional(),
  ingredients: z
    .array(
      z.object({
        ingredient_id: z.string().uuid(),
        quantity_grams: z.number().positive().max(100000),
        unit_label: z.string().trim().max(100).optional(),
      })
    )
    .min(1, "Add at least one ingredient"),
});

export type RecipeInput = z.infer<typeof recipeSchema>;

export async function saveRecipe(input: RecipeInput) {
  const parsed = recipeSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid recipe" };
  }
  const recipe = parsed.data;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return { error: "Not signed in" };

  // Recompute nutrition server-side from cached ingredient data — the
  // client preview is never trusted.
  const ingredientIds = recipe.ingredients.map((i) => i.ingredient_id);
  const { data: ingredientRows, error: ingError } = await supabase
    .from("ingredients")
    .select("id, nutrients")
    .in("id", ingredientIds);
  if (ingError) return { error: ingError.message };
  if (!ingredientRows || ingredientRows.length !== new Set(ingredientIds).size) {
    return { error: "One or more ingredients could not be found" };
  }

  const nutrientsById = new Map<string, NutrientMap>(
    ingredientRows.map((r) => [r.id, r.nutrients as NutrientMap])
  );
  const perServing = computeRecipeNutrition(
    recipe.ingredients.map((i) => ({
      per100g: nutrientsById.get(i.ingredient_id)!,
      quantityGrams: i.quantity_grams,
    })),
    recipe.servings
  );

  const recipeRow = {
    user_id: userId,
    name: recipe.name,
    description: recipe.description || null,
    instructions: recipe.instructions || null,
    servings: recipe.servings,
    prep_time_minutes: recipe.prep_time_minutes ?? null,
    computed_nutrition_per_serving: perServing,
  };

  let recipeId = recipe.id;
  if (recipeId) {
    const { error } = await supabase
      .from("recipes")
      .update(recipeRow)
      .eq("id", recipeId)
      .eq("user_id", userId);
    if (error) return { error: error.message };

    const { error: delError } = await supabase
      .from("recipe_ingredients")
      .delete()
      .eq("recipe_id", recipeId);
    if (delError) return { error: delError.message };
  } else {
    const { data, error } = await supabase
      .from("recipes")
      .insert(recipeRow)
      .select("id")
      .single();
    if (error) return { error: error.message };
    recipeId = data.id;
  }

  const { error: riError } = await supabase.from("recipe_ingredients").insert(
    recipe.ingredients.map((i) => ({
      recipe_id: recipeId,
      ingredient_id: i.ingredient_id,
      quantity_grams: i.quantity_grams,
      unit_label: i.unit_label || null,
    }))
  );
  if (riError) return { error: riError.message };

  revalidatePath("/recipes");
  revalidatePath(`/recipes/${recipeId}`);
  redirect(`/recipes/${recipeId}`);
}

export async function deleteRecipe(formData: FormData) {
  const recipeId = String(formData.get("recipe_id") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.from("recipes").delete().eq("id", recipeId);
  if (error) {
    redirect(`/recipes/${recipeId}?error=${encodeURIComponent(error.message)}`);
  }
  revalidatePath("/recipes");
  redirect("/recipes");
}

export async function logMeal(formData: FormData) {
  const recipeId = String(formData.get("recipe_id") ?? "");
  const date = String(formData.get("date") ?? "");
  const servings = Number(formData.get("servings_consumed"));

  if (!isValidISODate(date) || !(servings > 0)) {
    redirect(`/recipes/${recipeId}?error=${encodeURIComponent("Enter a valid date and servings")}`);
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: child } = await supabase
    .from("children")
    .select("id")
    .eq("user_id", userId)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (!child) {
    redirect("/settings?error=" + encodeURIComponent("Set up your child's profile before logging meals"));
  }

  const { error } = await supabase.from("meal_logs").insert({
    user_id: userId,
    child_id: child.id,
    recipe_id: recipeId,
    logged_date: date,
    servings_consumed: servings,
  });
  if (error) {
    redirect(`/recipes/${recipeId}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/dashboard");
  redirect(`/dashboard?date=${date}`);
}

export async function deleteMealLog(formData: FormData) {
  const logId = String(formData.get("log_id") ?? "");
  const date = String(formData.get("date") ?? "");

  const supabase = await createClient();
  await supabase.from("meal_logs").delete().eq("id", logId);

  revalidatePath("/dashboard");
  redirect(`/dashboard${isValidISODate(date) ? `?date=${date}` : ""}`);
}
