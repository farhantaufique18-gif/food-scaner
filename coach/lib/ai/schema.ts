import { z } from "zod";

const per100 = z.object({
  calories: z.number().describe("kcal per 100 g"),
  protein: z.number().describe("g per 100 g"),
  carbs: z.number().describe("g per 100 g"),
  fat: z.number().describe("g per 100 g"),
  fiber: z.number().describe("g per 100 g"),
  sugar: z.number().describe("total sugars, g per 100 g"),
  saturated_fat: z.number().describe("g per 100 g"),
  cholesterol: z.number().describe("mg per 100 g"),
  sodium: z.number().describe("mg per 100 g"),
  potassium: z.number().describe("mg per 100 g"),
  calcium: z.number().describe("mg per 100 g"),
  iron: z.number().describe("mg per 100 g"),
  magnesium: z.number().describe("mg per 100 g"),
  zinc: z.number().describe("mg per 100 g"),
  phosphorus: z.number().describe("mg per 100 g"),
});

/** Structured output the vision model must return. */
export const visionSchema = z.object({
  is_food: z.boolean().describe("false if the photo has no food or drink"),
  image_problem: z.string().nullable().describe("e.g. 'too dark', 'blurry'; null if fine"),
  items: z
    .array(
      z.object({
        name: z.string().describe("Common name, e.g. 'Chicken biryani' or 'Plain basmati rice'"),
        database_query: z.string().describe("Short generic English search term for the USDA database, e.g. 'rice white cooked'"),
        estimated_grams: z.number().describe("Edible portion weight in grams as served in the photo"),
        portion_description: z.string().describe("e.g. '1 cup', '2 rotis', '1 medium bowl'"),
        confidence: z.number().min(0).max(1).describe("Confidence in the identification and portion"),
        ingredients: z.array(z.string()).describe("Visible or very likely ingredients"),
        barcode: z.string().nullable().describe("Digits of a clearly readable barcode on a package, else null"),
        purine_level: z.enum(["low", "moderate", "high", "unknown"]).describe("Purine content (for gout)"),
        estimated_per_100g: per100.describe("Your best estimate of nutrients per 100 g of this item"),
      }),
    )
    .describe("Each distinct food separately (rice, curry, salad, sauce...)"),
  benefits: z.array(z.string()).describe("2–4 short, specific nutrition benefits of this meal"),
  concerns: z.array(z.string()).describe("Short possible concerns (fried, salty, sugary, processed...)"),
  allergen_flags: z.array(z.string()).describe("Each listed user allergy that is likely present, e.g. 'Contains peanuts — you listed a peanut allergy'"),
  diet_conflicts: z.array(z.string()).describe("Conflicts with the user's dietary preference, e.g. 'Contains chicken — you are vegetarian'"),
  clarification_question: z.string().nullable().describe("One short question if something important is unclear (e.g. 'Is this fried in ghee or oil?'), else null"),
});
export type VisionResult = z.infer<typeof visionSchema>;
