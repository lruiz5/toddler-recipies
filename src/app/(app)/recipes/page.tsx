import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { NutrientMap } from "@/lib/nutrition/types";

export default async function RecipesPage() {
  const supabase = await createClient();
  const { data: recipes } = await supabase
    .from("recipes")
    .select("id, name, description, servings, prep_time_minutes, computed_nutrition_per_serving")
    .order("created_at", { ascending: false });

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Recipes</h1>
        <Button render={<Link href="/recipes/new" />}>New recipe</Button>
      </div>

      {!recipes || recipes.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <p className="mb-4">No recipes yet.</p>
            <Button render={<Link href="/recipes/new" />}>
              Create your first recipe
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recipes.map((recipe) => {
            const n = recipe.computed_nutrition_per_serving as NutrientMap | null;
            return (
              <Link key={recipe.id} href={`/recipes/${recipe.id}`}>
                <Card className="h-full transition-shadow hover:shadow-md">
                  <CardHeader>
                    <CardTitle className="line-clamp-2 text-lg">
                      {recipe.name}
                    </CardTitle>
                    {recipe.description && (
                      <CardDescription className="line-clamp-2">
                        {recipe.description}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="flex flex-wrap gap-2">
                    {n?.calories != null && (
                      <Badge variant="secondary">
                        {Math.round(n.calories)} kcal / serving
                      </Badge>
                    )}
                    {recipe.prep_time_minutes != null && (
                      <Badge variant="outline">
                        {recipe.prep_time_minutes} min
                      </Badge>
                    )}
                    <Badge variant="outline">
                      {Number(recipe.servings)} servings
                    </Badge>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
