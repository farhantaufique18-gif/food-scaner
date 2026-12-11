// Open Food Facts — manufacturer nutrition labels of packaged foods, looked up by barcode.
import type { Nutrients } from "../types";
import { emptyNutrients } from "../types";

export interface LabelMatch {
  barcode: string;
  name: string;
  per100g: Nutrients;
  complete: boolean;
}

export async function lookupBarcode(barcode: string, signal?: AbortSignal): Promise<LabelMatch | null> {
  if (!/^\d{8,14}$/.test(barcode)) return null;
  const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}.json`, {
    signal,
    headers: { "User-Agent": "FoodCoach/1.0 (nutrition coach MVP)" },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { status?: number; product?: { product_name?: string; brands?: string; nutriments?: Record<string, unknown> } };
  if (data.status !== 1 || !data.product) return null;
  const nm = data.product.nutriments ?? {};
  const num = (k: string) => (nm[k] != null && nm[k] !== "" ? Number(nm[k]) : null);
  const n = emptyNutrients();
  const map: [keyof Nutrients, string, number][] = [
    ["calories", "energy-kcal_100g", 1], ["protein", "proteins_100g", 1], ["carbs", "carbohydrates_100g", 1],
    ["fat", "fat_100g", 1], ["fiber", "fiber_100g", 1], ["sugar", "sugars_100g", 1],
    ["saturated_fat", "saturated-fat_100g", 1], ["cholesterol", "cholesterol_100g", 1000],
    ["sodium", "sodium_100g", 1000], ["potassium", "potassium_100g", 1000], ["calcium", "calcium_100g", 1000],
    ["iron", "iron_100g", 1000], ["magnesium", "magnesium_100g", 1000], ["zinc", "zinc_100g", 1000],
    ["phosphorus", "phosphorus_100g", 1000],
  ];
  let found = 0;
  for (const [key, field, mult] of map) {
    const v = num(field);
    if (v != null && !Number.isNaN(v)) {
      n[key] = v * mult;
      found++;
    }
  }
  if (num("energy-kcal_100g") == null) return null;
  const name = [data.product.product_name, data.product.brands].filter(Boolean).join(" – ") || `Product ${barcode}`;
  return { barcode, name, per100g: n, complete: found >= 8 };
}
