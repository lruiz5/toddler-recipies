import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { searchFoods, foodDisplayName } from "@/lib/fdc/client";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const query = request.nextUrl.searchParams.get("q")?.trim();
  if (!query) {
    return NextResponse.json({ results: [] });
  }

  try {
    const foods = await searchFoods(query);
    const results = foods.map((food) => ({
      fdcId: food.fdcId,
      name: foodDisplayName(food),
      dataType: food.dataType,
      brandOwner: food.brandOwner ?? null,
    }));
    return NextResponse.json({ results });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Ingredient search failed" },
      { status: 502 }
    );
  }
}
