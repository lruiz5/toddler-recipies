import "server-only";

import type { NutrientKey, NutrientMap } from "@/lib/nutrition/types";

const FDC_BASE = "https://api.nal.usda.gov/fdc/v1";

/**
 * FDC nutrient numbers -> our canonical keys. Amounts in FDC food records
 * are per 100 g (or 100 ml) for all data types.
 */
const FDC_NUTRIENT_NUMBERS: Record<string, NutrientKey> = {
  "208": "calories", // Energy (kcal)
  "203": "protein_g",
  "204": "fat_g",
  "205": "carbs_g",
  "291": "fiber_g",
  "269": "sugars_g",
  "301": "calcium_mg",
  "303": "iron_mg",
  "304": "magnesium_mg",
  "306": "potassium_mg",
  "307": "sodium_mg",
  "309": "zinc_mg",
  "320": "vitamin_a_mcg_rae",
  "401": "vitamin_c_mg",
  "328": "vitamin_d_mcg", // D2 + D3, mcg
  "323": "vitamin_e_mg", // alpha-tocopherol
  "435": "folate_mcg_dfe",
  "418": "vitamin_b12_mcg",
};

// Fallbacks when the preferred nutrient number is absent for a food:
// Foundation Foods often report energy only as Atwater factors, and some
// foods report only total folate rather than DFE.
const FALLBACK_NUMBERS: Record<string, NutrientKey> = {
  "958": "calories", // Energy, Atwater Specific Factors
  "957": "calories", // Energy, Atwater General Factors
  "417": "folate_mcg_dfe", // Folate, total (mcg)
};

interface FdcFoodNutrientDetail {
  nutrient?: { number?: string; unitName?: string };
  amount?: number;
  // Search-endpoint shape
  nutrientNumber?: string;
  unitName?: string;
  value?: number;
}

export interface FdcFood {
  fdcId: number;
  description: string;
  dataType: string;
  brandOwner?: string;
  brandName?: string;
  servingSize?: number;
  servingSizeUnit?: string;
  householdServingFullText?: string;
  foodNutrients?: FdcFoodNutrientDetail[];
}

function apiKey(): string {
  const key = process.env.FDC_API_KEY;
  if (!key) throw new Error("FDC_API_KEY is not set");
  return key;
}

export async function searchFoods(
  query: string,
  pageSize = 20
): Promise<FdcFood[]> {
  const res = await fetch(`${FDC_BASE}/foods/search?api_key=${apiKey()}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query,
      pageSize,
      dataType: ["Foundation", "SR Legacy", "Branded"],
    }),
  });
  if (!res.ok) {
    throw new Error(`FDC search failed: ${res.status} ${await res.text()}`);
  }
  const data = await res.json();
  return data.foods ?? [];
}

export async function getFood(fdcId: number): Promise<FdcFood> {
  const res = await fetch(`${FDC_BASE}/food/${fdcId}?api_key=${apiKey()}`);
  if (!res.ok) {
    throw new Error(`FDC food ${fdcId} fetch failed: ${res.status}`);
  }
  return res.json();
}

/**
 * Normalize an FDC food's nutrients (either endpoint shape) to our canonical
 * per-100g map. kJ energy entries are skipped so only kcal is captured.
 */
export function normalizeNutrients(food: FdcFood): NutrientMap {
  const out: NutrientMap = {};
  const fallbacks: NutrientMap = {};

  for (const fn of food.foodNutrients ?? []) {
    const number = fn.nutrient?.number ?? fn.nutrientNumber;
    const unit = (fn.nutrient?.unitName ?? fn.unitName ?? "").toUpperCase();
    const amount = fn.amount ?? fn.value;
    if (!number || amount == null) continue;
    if (number === "208" && unit === "KJ") continue;

    const key = FDC_NUTRIENT_NUMBERS[number];
    if (key) {
      out[key] = amount;
      continue;
    }
    const fallbackKey = FALLBACK_NUMBERS[number];
    if (fallbackKey && fallbacks[fallbackKey] == null) {
      fallbacks[fallbackKey] = amount;
    }
  }

  for (const [key, value] of Object.entries(fallbacks) as [
    NutrientKey,
    number
  ][]) {
    if (out[key] == null) out[key] = value;
  }

  return out;
}

/** Display name for a food (branded foods get their brand appended). */
export function foodDisplayName(food: FdcFood): string {
  const desc = titleCase(food.description);
  const brand = food.brandName || food.brandOwner;
  return brand ? `${desc} (${titleCase(brand)})` : desc;
}

function titleCase(s: string): string {
  // FDC descriptions are often ALL CAPS, especially for branded foods.
  if (s !== s.toUpperCase()) return s;
  return s
    .toLowerCase()
    .replace(/(^|[\s,(-])([a-z])/g, (_, sep, ch) => sep + ch.toUpperCase());
}
