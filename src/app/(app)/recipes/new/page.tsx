import { RecipeForm } from "@/components/recipe-form";

export default function NewRecipePage() {
  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold">New recipe</h1>
      <RecipeForm />
    </div>
  );
}
