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

export const PRODUCT_CATEGORIES = [
  "vitamin", "mineral", "supplement", "herbal", "sports_nutrition", "medicine_otc", "medicine_rx",
  "skin_care", "hair_care", "baby_care", "oral_care", "personal_care", "medical_device", "other",
] as const;
export const UAE_STATUS = ["otc", "pharmacy_only", "prescription", "supplement", "cosmetic", "device", "unknown"] as const;

/** A non-food product: supplement, vitamin, mineral, medicine, cream, cosmetic, device... */
export const productSchema = z.object({
  name: z.string().describe("Product name as printed, e.g. 'Centrum Advance' or 'CeraVe Moisturising Cream'"),
  brand: z.string().nullable().describe("Brand / manufacturer if visible, else null"),
  category: z.enum(PRODUCT_CATEGORIES).describe("Best matching category"),
  form: z.string().describe("Dosage form, e.g. 'film-coated tablets', 'softgel capsules', 'cream', 'syrup', 'gel', 'shampoo'"),
  pack_size: z.string().nullable().describe("e.g. '30 tablets', '50 ml'; null if not visible"),
  summary: z.string().describe("One or two plain sentences: what this product is and what it is mainly for"),
  active_ingredients: z
    .array(z.object({ name: z.string(), amount: z.string().nullable().describe("Strength per unit as printed, e.g. '1000 IU', '500 mg', '2%'. null if not readable — never invent") }))
    .describe("Key active ingredients"),
  uses: z.array(z.string()).describe("3–6 short indications / what people use it for"),
  benefits: z.array(z.string()).describe("3–6 short, specific, honest benefits"),
  how_to_use: z.string().describe("Usual adult use as printed on the pack; for medicines add 'or as directed by your doctor or pharmacist'"),
  evidence_note: z.string().nullable().describe("One honest sentence on how strong the evidence is or when it actually helps (e.g. 'Biotin helps hair only if you are deficient'); null if not relevant"),
  cautions: z.array(z.string()).describe("Key warnings and precautions"),
  side_effects: z.array(z.string()).describe("Common side effects"),
  interactions: z.array(z.string()).describe("Important interactions with medicines, foods or other supplements"),
  not_suitable_for: z.array(z.string()).describe("Who should avoid it or ask a doctor first (pregnancy, children, conditions)"),
  personal_alerts: z.array(z.string()).describe("Alerts specific to THIS user's listed health conditions, allergies and diet (e.g. gelatin capsule for a vegetarian). Empty if none"),
  uae_status: z.enum(UAE_STATUS).describe("How this kind of product is usually sold in UAE pharmacies: otc (general sale), pharmacy_only, prescription, supplement (health/food supplement), cosmetic, device, unknown"),
  confidence: z.number().min(0).max(1).describe("Confidence in the identification"),
});
export type ProductInfo = z.infer<typeof productSchema>;

/** Structured output the vision model must return. */
export const visionSchema = z.object({
  scan_type: z.enum(["food", "product", "none"]).describe("food = meal, snack, drink or packaged food to eat; product = supplement, vitamin, mineral, medicine, cream, cosmetic, personal care or device; none = neither"),
  is_food: z.boolean().describe("true only when scan_type is food"),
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
    .describe("Each distinct food separately (rice, curry, salad, sauce...). Empty when scan_type is not food"),
  benefits: z.array(z.string()).describe("2–4 short, specific nutrition benefits of this meal"),
  concerns: z.array(z.string()).describe("Short possible concerns (fried, salty, sugary, processed...)"),
  allergen_flags: z.array(z.string()).describe("Each listed user allergy that is likely present, e.g. 'Contains peanuts — you listed a peanut allergy'"),
  diet_conflicts: z.array(z.string()).describe("Conflicts with the user's dietary preference, e.g. 'Contains chicken — you are vegetarian'"),
  clarification_question: z.string().nullable().describe("One short question if something important is unclear (e.g. 'Is this fried in ghee or oil?'), else null"),
  product: productSchema.nullable().describe("Filled ONLY when scan_type is product, else null"),
});
export type VisionResult = z.infer<typeof visionSchema>;
