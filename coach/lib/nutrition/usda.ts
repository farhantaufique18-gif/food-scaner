// USDA FoodData Central — official US government nutrient database (live API).
import type { Nutrients } from "../types";
import { emptyNutrients } from "../types";

const NUTRIENT_IDS: Record<number, keyof Nutrients> = {
  1008: "calories", 2047: "calories", 2048: "calories",
  1003: "protein", 1005: "carbs", 1004: "fat", 1079: "fiber",
  2000: "sugar", 1063: "sugar", 1258: "saturated_fat", 1253: "cholesterol",
  1093: "sodium", 1092: "potassium", 1087: "calcium", 1089: "iron",
  1090: "magnesium", 1095: "zinc", 1091: "phosphorus",
};

export interface UsdaMatch {
  fdcId: number;
  description: string;
  dataType: string;
  per100g: Nutrients;
}

interface FdcFood {
  fdcId: number;
  description: string;
  dataType: string;
  foodNutrients?: { nutrientId?: number; value?: number; unitName?: string }[];
}

export function usdaKey() {
  return process.env.NUTRITION_API_KEY || "DEMO_KEY";
}

export function parseFdcFood(f: FdcFood): UsdaMatch | null {
  const n = emptyNutrients();
  const seen = new Set<keyof Nutrients>();
  for (const fn of f.foodNutrients ?? []) {
    const key = fn.nutrientId ? NUTRIENT_IDS[fn.nutrientId] : undefined;
    if (!key || typeof fn.value !== "number") continue;
    if (key === "calories" && fn.unitName && fn.unitName.toUpperCase() !== "KCAL") continue;
    if (seen.has(key) && key === "calories") continue; // prefer the first energy value (1008)
    n[key] = fn.value;
    seen.add(key);
  }
  if (!seen.has("calories")) return null;
  return { fdcId: f.fdcId, description: f.description, dataType: f.dataType, per100g: n };
}

/** Search the USDA database. Throws on network/API failure so callers can fall back. */
export async function searchUsdaList(query: string, signal?: AbortSignal, pageSize = 8): Promise<UsdaMatch[]> {
  const url = new URL("https://api.nal.usda.gov/fdc/v1/foods/search");
  url.searchParams.set("api_key", usdaKey());
  url.searchParams.set("query", query);
  url.searchParams.set("pageSize", String(pageSize));
  url.searchParams.set("dataType", "Foundation,SR Legacy,Survey (FNDDS)");
  const res = await fetch(url, { signal, headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`USDA API error ${res.status}: ${(await res.text().catch(() => "")).slice(0, 120)}`);
  const data = (await res.json()) as { foods?: FdcFood[] };
  return (data.foods ?? []).map(parseFdcFood).filter((m): m is UsdaMatch => !!m);
}

export async function searchUsda(query: string, signal?: AbortSignal): Promise<UsdaMatch | null> {
  return (await searchUsdaList(query, signal))[0] ?? null;
}
