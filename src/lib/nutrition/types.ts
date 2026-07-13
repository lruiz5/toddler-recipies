/**
 * Canonical nutrient keys used everywhere in the app.
 * Ingredient rows store these per 100 g; recipes store them per serving.
 */
export const NUTRIENT_DEFS = {
  calories: { label: "Calories", unit: "kcal" },
  protein_g: { label: "Protein", unit: "g" },
  fat_g: { label: "Total Fat", unit: "g" },
  carbs_g: { label: "Carbohydrates", unit: "g" },
  fiber_g: { label: "Fiber", unit: "g" },
  sugars_g: { label: "Total Sugars", unit: "g" },
  calcium_mg: { label: "Calcium", unit: "mg" },
  iron_mg: { label: "Iron", unit: "mg" },
  zinc_mg: { label: "Zinc", unit: "mg" },
  magnesium_mg: { label: "Magnesium", unit: "mg" },
  potassium_mg: { label: "Potassium", unit: "mg" },
  sodium_mg: { label: "Sodium", unit: "mg" },
  vitamin_a_mcg_rae: { label: "Vitamin A", unit: "mcg RAE" },
  vitamin_c_mg: { label: "Vitamin C", unit: "mg" },
  vitamin_d_mcg: { label: "Vitamin D", unit: "mcg" },
  vitamin_e_mg: { label: "Vitamin E", unit: "mg" },
  folate_mcg_dfe: { label: "Folate", unit: "mcg DFE" },
  vitamin_b12_mcg: { label: "Vitamin B12", unit: "mcg" },
} as const;

export type NutrientKey = keyof typeof NUTRIENT_DEFS;

/** Amounts keyed by nutrient; missing keys mean "no data", not zero. */
export type NutrientMap = Partial<Record<NutrientKey, number>>;

export const NUTRIENT_KEYS = Object.keys(NUTRIENT_DEFS) as NutrientKey[];

export interface Ingredient {
  id: string;
  fdc_id: number;
  name: string;
  brand_owner: string | null;
  data_type: string;
  serving_size: number | null;
  serving_size_unit: string | null;
  household_serving: string | null;
  nutrients: NutrientMap;
}

export interface RecipeIngredientInput {
  ingredient_id: string;
  quantity_grams: number;
  unit_label?: string | null;
}
