import Link from "next/link";
import {
  Apple,
  Carrot,
  Clock,
  CookingPot,
  Salad,
  Soup,
  Users,
  type LucideIcon,
} from "lucide-react";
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

// Placeholder art until recipe photos land (v2): a deterministic pastel
// band + food icon per recipe, so the grid reads like a recipe site.
const PLACEHOLDERS: { band: string; icon: LucideIcon }[] = [
  { band: "bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300", icon: Apple },
  { band: "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300", icon: Salad },
  { band: "bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-300", icon: Carrot },
  { band: "bg-rose-100 text-rose-500 dark:bg-rose-900/40 dark:text-rose-300", icon: Soup },
  { band: "bg-sky-100 text-sky-600 dark:bg-sky-900/40 dark:text-sky-300", icon: CookingPot },
];

function placeholderFor(name: string) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)!) % 997;
  return PLACEHOLDERS[hash % PLACEHOLDERS.length];
}

export default async function RecipesPage() {
  const supabase = await createClient();
  const { data: recipes } = await supabase
    .from("recipes")
    .select("id, name, description, servings, prep_time_minutes, computed_nutrition_per_serving")
    .order("created_at", { ascending: false });

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-semibold">Recipes</h1>
        <Button render={<Link href="/recipes/new" />}>New recipe</Button>
      </div>

      {!recipes || recipes.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
              <CookingPot className="size-6" aria-hidden />
            </div>
            <p className="mb-1 font-heading text-lg font-medium">
              No recipes yet
            </p>
            <p className="mb-5 text-sm text-muted-foreground">
              Build your first recipe and we&apos;ll compute the nutrition for
              you.
            </p>
            <Button render={<Link href="/recipes/new" />}>
              Create your first recipe
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recipes.map((recipe) => {
            const n = recipe.computed_nutrition_per_serving as NutrientMap | null;
            const placeholder = placeholderFor(recipe.name);
            const PlaceholderIcon = placeholder.icon;
            return (
              <Link
                key={recipe.id}
                href={`/recipes/${recipe.id}`}
                className="group rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <Card className="h-full pt-0 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-lg">
                  <div
                    className={`flex h-28 items-center justify-center ${placeholder.band}`}
                  >
                    <PlaceholderIcon
                      className="size-10 transition-transform duration-200 group-hover:scale-110"
                      strokeWidth={1.5}
                      aria-hidden
                    />
                  </div>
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
                        <Clock aria-hidden />
                        {recipe.prep_time_minutes} min
                      </Badge>
                    )}
                    <Badge variant="outline">
                      <Users aria-hidden />
                      {Number(recipe.servings)} serving
                      {Number(recipe.servings) !== 1 ? "s" : ""}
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
