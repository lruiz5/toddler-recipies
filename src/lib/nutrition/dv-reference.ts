import type { NutrientKey } from "./types";

/**
 * Daily reference values by age band, from the NASEM/IOM Dietary Reference
 * Intakes (DRI) summary tables (https://www.nap.edu):
 *  - Vitamins & elements: DRI RDA/AI summary tables (1997-2011 reports).
 *  - Potassium AI & sodium CDRR: DRI for Sodium and Potassium (2019 update).
 *  - Protein/carbs/fiber: DRI for Energy and Macronutrients (2002/2005).
 *  - Calories: rough Estimated Energy Requirement midpoints — actual needs
 *    vary by sex, weight, and activity; treated as a soft display target.
 *
 * There is no official "1-5" band: DRIs are published for ages 1-3 and 4-8,
 * so a 4-5 year old uses the 4-8 band.
 */
export type AgeBand = "1-3" | "4-8";

export type DvBasis = "RDA" | "AI" | "CDRR" | "estimate";

export interface DvEntry {
  /** Daily target (or limit) amount, in the nutrient's canonical unit. */
  value: number;
  basis: DvBasis;
  /** "goal" = aim to reach; "limit" = aim to stay under. */
  direction: "goal" | "limit";
}

export const DV_REFERENCE: Record<
  AgeBand,
  Partial<Record<NutrientKey, DvEntry>>
> = {
  "1-3": {
    calories: { value: 1000, basis: "estimate", direction: "goal" },
    protein_g: { value: 13, basis: "RDA", direction: "goal" },
    carbs_g: { value: 130, basis: "RDA", direction: "goal" },
    fiber_g: { value: 19, basis: "AI", direction: "goal" },
    calcium_mg: { value: 700, basis: "RDA", direction: "goal" },
    iron_mg: { value: 7, basis: "RDA", direction: "goal" },
    zinc_mg: { value: 3, basis: "RDA", direction: "goal" },
    magnesium_mg: { value: 80, basis: "RDA", direction: "goal" },
    potassium_mg: { value: 2000, basis: "AI", direction: "goal" },
    sodium_mg: { value: 1200, basis: "CDRR", direction: "limit" },
    vitamin_a_mcg_rae: { value: 300, basis: "RDA", direction: "goal" },
    vitamin_c_mg: { value: 15, basis: "RDA", direction: "goal" },
    vitamin_d_mcg: { value: 15, basis: "RDA", direction: "goal" },
    vitamin_e_mg: { value: 6, basis: "RDA", direction: "goal" },
    folate_mcg_dfe: { value: 150, basis: "RDA", direction: "goal" },
    vitamin_b12_mcg: { value: 0.9, basis: "RDA", direction: "goal" },
  },
  "4-8": {
    calories: { value: 1400, basis: "estimate", direction: "goal" },
    protein_g: { value: 19, basis: "RDA", direction: "goal" },
    carbs_g: { value: 130, basis: "RDA", direction: "goal" },
    fiber_g: { value: 25, basis: "AI", direction: "goal" },
    calcium_mg: { value: 1000, basis: "RDA", direction: "goal" },
    iron_mg: { value: 10, basis: "RDA", direction: "goal" },
    zinc_mg: { value: 5, basis: "RDA", direction: "goal" },
    magnesium_mg: { value: 130, basis: "RDA", direction: "goal" },
    potassium_mg: { value: 2300, basis: "AI", direction: "goal" },
    sodium_mg: { value: 1500, basis: "CDRR", direction: "limit" },
    vitamin_a_mcg_rae: { value: 400, basis: "RDA", direction: "goal" },
    vitamin_c_mg: { value: 25, basis: "RDA", direction: "goal" },
    vitamin_d_mcg: { value: 15, basis: "RDA", direction: "goal" },
    vitamin_e_mg: { value: 7, basis: "RDA", direction: "goal" },
    folate_mcg_dfe: { value: 200, basis: "RDA", direction: "goal" },
    vitamin_b12_mcg: { value: 1.2, basis: "RDA", direction: "goal" },
  },
};

/** Age in whole years on `onDate`. */
export function ageInYears(birthdate: string, onDate: Date = new Date()): number {
  const birth = new Date(birthdate + "T00:00:00");
  let age = onDate.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    onDate.getMonth() < birth.getMonth() ||
    (onDate.getMonth() === birth.getMonth() &&
      onDate.getDate() < birth.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}

/**
 * DRI band for a birthdate. Under-1s and over-8s are clamped to the nearest
 * band — the app targets ages 1-5, so both are edge cases.
 */
export function ageBandForBirthdate(
  birthdate: string,
  onDate: Date = new Date()
): AgeBand {
  return ageInYears(birthdate, onDate) < 4 ? "1-3" : "4-8";
}
