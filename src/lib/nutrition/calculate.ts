import type { NutrientKey, NutrientMap } from "./types";
import { NUTRIENT_KEYS } from "./types";
import { DV_REFERENCE, type AgeBand } from "./dv-reference";

/** Scale a per-100g nutrient map to a given gram amount. */
export function scaleNutrients(per100g: NutrientMap, grams: number): NutrientMap {
  const out: NutrientMap = {};
  for (const key of NUTRIENT_KEYS) {
    const v = per100g[key];
    if (v != null) out[key] = (v * grams) / 100;
  }
  return out;
}

/** Sum nutrient maps; a key appears in the result if any input has it. */
export function sumNutrients(maps: NutrientMap[]): NutrientMap {
  const out: NutrientMap = {};
  for (const map of maps) {
    for (const key of NUTRIENT_KEYS) {
      const v = map[key];
      if (v != null) out[key] = (out[key] ?? 0) + v;
    }
  }
  return out;
}

export function divideNutrients(map: NutrientMap, divisor: number): NutrientMap {
  const out: NutrientMap = {};
  for (const key of NUTRIENT_KEYS) {
    const v = map[key];
    if (v != null) out[key] = v / divisor;
  }
  return out;
}

export function multiplyNutrients(map: NutrientMap, factor: number): NutrientMap {
  const out: NutrientMap = {};
  for (const key of NUTRIENT_KEYS) {
    const v = map[key];
    if (v != null) out[key] = v * factor;
  }
  return out;
}

/**
 * Per-serving nutrition for a recipe from its ingredient amounts.
 */
export function computeRecipeNutrition(
  rows: { per100g: NutrientMap; quantityGrams: number }[],
  servings: number
): NutrientMap {
  const total = sumNutrients(
    rows.map((r) => scaleNutrients(r.per100g, r.quantityGrams))
  );
  return divideNutrients(total, servings);
}

export interface DvProgress {
  key: NutrientKey;
  intake: number;
  target: number;
  /** 0-100+ (uncapped); for limits this is "% of the limit used". */
  percent: number;
  direction: "goal" | "limit";
  basis: string;
}

/** Daily intake vs. the DV reference for an age band. */
export function dvProgress(intake: NutrientMap, band: AgeBand): DvProgress[] {
  const ref = DV_REFERENCE[band];
  const out: DvProgress[] = [];
  for (const key of NUTRIENT_KEYS) {
    const entry = ref[key];
    if (!entry) continue;
    const amount = intake[key] ?? 0;
    out.push({
      key,
      intake: amount,
      target: entry.value,
      percent: (amount / entry.value) * 100,
      direction: entry.direction,
      basis: entry.basis,
    });
  }
  return out;
}
