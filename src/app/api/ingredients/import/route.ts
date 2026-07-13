import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getFood, normalizeNutrients, foodDisplayName } from "@/lib/fdc/client";

/**
 * Imports an FDC food into the shared `ingredients` cache (if not already
 * there) and returns the cached row, nutrients included.
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const fdcId = Number(body?.fdcId);
  if (!Number.isInteger(fdcId) || fdcId <= 0) {
    return NextResponse.json({ error: "Invalid fdcId" }, { status: 400 });
  }

  const { data: existing } = await supabase
    .from("ingredients")
    .select("*")
    .eq("fdc_id", fdcId)
    .maybeSingle();
  if (existing) {
    return NextResponse.json({ ingredient: existing });
  }

  try {
    const food = await getFood(fdcId);
    const nutrients = normalizeNutrients(food);

    const { error: insertError } = await supabase.from("ingredients").insert({
      fdc_id: food.fdcId,
      name: foodDisplayName(food),
      brand_owner: food.brandOwner ?? null,
      data_type: food.dataType,
      serving_size: food.servingSize ?? null,
      serving_size_unit: food.servingSizeUnit ?? null,
      household_serving: food.householdServingFullText ?? null,
      nutrients,
    });
    // A concurrent request may have inserted the same food; the unique
    // fdc_id constraint makes that a benign race — just read it back.
    if (insertError && insertError.code !== "23505") {
      throw insertError;
    }

    const { data: ingredient, error: selectError } = await supabase
      .from("ingredients")
      .select("*")
      .eq("fdc_id", fdcId)
      .single();
    if (selectError) throw selectError;

    return NextResponse.json({ ingredient });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Ingredient import failed" },
      { status: 502 }
    );
  }
}
