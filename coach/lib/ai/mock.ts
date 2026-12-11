// DEMO ONLY. Used when AI_PROVIDER=mock outside production, so the app can be
// developed without an AI key. Results are flagged is_demo=true and shown with a DEMO banner.
import type { VisionResult } from "./schema";

export function mockVision(): VisionResult {
  const z = { cholesterol: 0, potassium: 0, calcium: 0, iron: 0, magnesium: 0, zinc: 0, phosphorus: 0 };
  return {
    scan_type: "food",
    is_food: true,
    image_problem: null,
    items: [
      {
        name: "DEMO: Basmati rice", database_query: "rice white cooked", estimated_grams: 200, portion_description: "1 plate",
        confidence: 0.8, ingredients: ["rice"], barcode: null, purine_level: "low",
        estimated_per_100g: { calories: 130, protein: 2.7, carbs: 28, fat: 0.3, fiber: 0.4, sugar: 0.1, saturated_fat: 0.1, sodium: 1, ...z, potassium: 35, phosphorus: 43 },
      },
      {
        name: "DEMO: Butter chicken", database_query: "chicken curry", estimated_grams: 150, portion_description: "1 bowl",
        confidence: 0.7, ingredients: ["chicken", "butter", "cream", "tomato"], barcode: null, purine_level: "moderate",
        estimated_per_100g: { calories: 180, protein: 13, carbs: 5, fat: 12, fiber: 1, sugar: 3, saturated_fat: 6, sodium: 420, ...z, cholesterol: 70, potassium: 250, phosphorus: 140 },
      },
    ],
    benefits: ["DEMO result — good protein from chicken"],
    concerns: ["DEMO result — cream and butter add saturated fat"],
    allergen_flags: [],
    diet_conflicts: [],
    clarification_question: null,
    product: null,
  };
}
