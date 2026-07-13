import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { RecipeForm, type RecipeFormInitial } from "@/components/recipe-form";
import type { Ingredient } from "@/lib/nutrition/types";

export default async function EditRecipePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: recipe } = await supabase
    .from("recipes")
    .select(
      `id, name, description, instructions, servings, prep_time_minutes,
       recipe_ingredients ( quantity_grams, unit_label, ingredients ( * ) )`
    )
    .eq("id", id)
    .maybeSingle();

  if (!recipe) notFound();

  const initial: RecipeFormInitial = {
    id: recipe.id,
    name: recipe.name,
    description: recipe.description ?? "",
    instructions: recipe.instructions ?? "",
    servings: Number(recipe.servings),
    prep_time_minutes: recipe.prep_time_minutes,
    rows: recipe.recipe_ingredients
      .filter((ri) => ri.ingredients)
      .map((ri) => ({
        ingredient: ri.ingredients as unknown as Ingredient,
        quantity_grams: Number(ri.quantity_grams),
        unit_label: ri.unit_label ?? "",
      })),
  };

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Edit recipe</h1>
      <RecipeForm initial={initial} />
    </div>
  );
}
