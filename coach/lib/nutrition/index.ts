// Nutrition-data service layer. Order of trust:
//   1. Manufacturer label (Open Food Facts, by barcode)
//   2. USDA FoodData Central (official database)
//   3. AI estimate (clearly labelled)
// New sources (restaurant APIs, Indian IFCT tables, etc.) can be added here.
import type { FoodItem, Nutrients } from "../types";
import { lookupBarcode } from "./openfoodfacts";
import { searchUsda, searchUsdaList } from "./usda";

export interface ItemHint {
  name: string;
  database_query: string;
  grams: number;
  confidence: number;
  ingredients: string[];
  barcode: string | null;
  purine_level: FoodItem["purine_level"];
  ai_per100g: Nutrients;
}

function timeout(ms: number) {
  return AbortSignal.timeout(ms);
}

/** True when two estimates disagree so much that the database match is probably the wrong food. */
function implausible(db: Nutrients, ai: Nutrients) {
  const a = db.calories, b = ai.calories;
  if (!b || !a) return false;
  return Math.abs(a - b) / Math.max(a, b) > 0.6;
}

export interface ResolveResult {
  item: FoodItem;
  warnings: string[];
}

export async function resolveItem(h: ItemHint): Promise<ResolveResult> {
  const warnings: string[] = [];
  const base = { name: h.name, grams: h.grams, confidence: h.confidence, ingredients: h.ingredients, purine_level: h.purine_level };

  if (h.barcode) {
    try {
      const label = await lookupBarcode(h.barcode, timeout(6000));
      if (label) {
        return { item: { ...base, name: label.name, per100g: label.per100g, source: "label", source_detail: `Manufacturer label via Open Food Facts (barcode ${label.barcode})` }, warnings };
      }
    } catch {
      warnings.push("Barcode database unavailable.");
    }
  }

  try {
    const match = await searchUsda(h.database_query || h.name, timeout(8000));
    if (match && !implausible(match.per100g, h.ai_per100g)) {
      // USDA search results often omit some minerals; fill gaps from the AI estimate and say so.
      const filled: string[] = [];
      const per100g = { ...match.per100g };
      for (const k of ["fiber", "sugar", "cholesterol", "potassium", "calcium", "iron", "magnesium", "zinc", "phosphorus", "saturated_fat", "sodium"] as const) {
        if (!per100g[k] && h.ai_per100g[k]) {
          per100g[k] = h.ai_per100g[k];
          filled.push(k.replace("_", " "));
        }
      }
      return {
        item: {
          ...base,
          per100g,
          source: "usda",
          source_detail: `USDA FoodData Central: "${match.description}" (FDC ${match.fdcId})${filled.length ? `; ${filled.join(", ")} estimated by AI` : ""}`,
        },
        warnings,
      };
    }
    if (match) warnings.push(`Database match for "${h.name}" did not fit the photo, so the AI estimate is used.`);
  } catch {
    warnings.push("Nutrition database unavailable right now — AI estimates used.");
  }

  return { item: { ...base, per100g: h.ai_per100g, source: "ai_estimate", source_detail: "AI estimate (no reliable database match found)" }, warnings };
}

export async function searchFoods(query: string) {
  return searchUsdaList(query, timeout(8000), 10);
}
