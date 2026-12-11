// Shared, type-safe data structures used by server and client.

export const SEXES = ["male", "female"] as const;
export type Sex = (typeof SEXES)[number];

export const ACTIVITY_LEVELS = ["sedentary", "light", "moderate", "active", "very_active"] as const;
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];

export const GOALS = ["lose", "maintain", "gain"] as const;
export type Goal = (typeof GOALS)[number];

export const DIETS = ["none", "vegetarian", "eggetarian", "vegan", "halal", "pescatarian", "jain"] as const;
export type Diet = (typeof DIETS)[number];

export const CONDITIONS = [
  "diabetes",
  "prediabetes",
  "hypertension",
  "high_cholesterol",
  "heart_disease",
  "kidney_disease",
  "fatty_liver",
  "gout",
  "pcos",
  "anemia",
  "osteoporosis",
] as const;
export type Condition = (typeof CONDITIONS)[number];

export const MEAL_TYPES = ["breakfast", "lunch", "snack", "dinner"] as const;
export type MealType = (typeof MEAL_TYPES)[number];

/** Every nutrient the app tracks. Units: kcal, g, mg. */
export interface Nutrients {
  calories: number; // kcal
  protein: number; // g
  carbs: number; // g
  fat: number; // g
  fiber: number; // g
  sugar: number; // g
  saturated_fat: number; // g
  cholesterol: number; // mg
  sodium: number; // mg
  potassium: number; // mg
  calcium: number; // mg
  iron: number; // mg
  magnesium: number; // mg
  zinc: number; // mg
  phosphorus: number; // mg
}
export const NUTRIENT_KEYS: (keyof Nutrients)[] = [
  "calories", "protein", "carbs", "fat", "fiber", "sugar", "saturated_fat", "cholesterol",
  "sodium", "potassium", "calcium", "iron", "magnesium", "zinc", "phosphorus",
];
export const MINERAL_KEYS = ["sodium", "potassium", "calcium", "iron", "magnesium", "zinc", "phosphorus"] as const;
export type MineralKey = (typeof MINERAL_KEYS)[number];

export interface Targets {
  bmr: number;
  tdee: number;
  calorie_target: number;
  protein_target: number;
  carb_target: number;
  fat_target: number;
  fiber_target: number;
  /** Daily upper limits (never exceed). */
  sugar_limit: number;
  saturated_fat_limit: number;
  cholesterol_limit: number;
  sodium_limit: number;
  potassium_limit: number | null; // only for kidney disease
  phosphorus_limit: number | null; // only for kidney disease
  /** Daily goals for minerals (RDA / AI). */
  potassium_goal: number;
  calcium_goal: number;
  iron_goal: number;
  magnesium_goal: number;
  zinc_goal: number;
  phosphorus_goal: number;
  notes: string[];
}

export interface Profile {
  user_id: string;
  name: string;
  weight: number; // kg
  height: number; // cm
  age: number;
  sex: Sex;
  activity_level: ActivityLevel;
  goal: Goal;
  dietary_preferences: Diet;
  allergies: string[];
  conditions: Condition[];
  /** When true, calorie/macro targets were set by hand and are not auto-recalculated. */
  manual_targets: boolean;
  calorie_target: number;
  protein_target: number;
  carb_target: number;
  fat_target: number;
  fiber_target: number;
  updated_at: string;
}

export type NutritionSource = "usda" | "label" | "ai_estimate" | "manual";

export interface FoodItem {
  name: string;
  grams: number;
  /** Nutrients for 100 g, so the portion can be edited and recalculated. */
  per100g: Nutrients;
  source: NutritionSource;
  source_detail: string;
  confidence: number; // 0..1
  ingredients?: string[];
  purine_level?: "low" | "moderate" | "high" | "unknown";
}

export interface FoodEntry extends Nutrients {
  id: string;
  user_id: string;
  date: string; // YYYY-MM-DD (user's local date)
  meal_type: MealType;
  food_name: string;
  portion: string;
  estimated_weight: number; // g
  confidence: number;
  source: string;
  items: FoodItem[];
  created_at: string;
}

export interface WeightLog {
  user_id: string;
  date: string;
  weight: number;
}

export type AlertLevel = "danger" | "warning" | "good" | "info";
export interface HealthAlert {
  level: AlertLevel;
  condition: Condition | "general" | "allergy" | "diet";
  title: string;
  message: string;
}

export interface AnalysisResult {
  kind?: "food";
  items: FoodItem[];
  totals: Nutrients;
  total_grams: number;
  confidence: number;
  food_name: string;
  portion: string;
  benefits: string[];
  concerns: string[];
  allergen_flags: string[];
  diet_conflicts: string[];
  clarification_question: string | null;
  is_demo: boolean;
  source_summary: string;
}

export function emptyNutrients(): Nutrients {
  return Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, 0])) as unknown as Nutrients;
}

export function scaleNutrients(per100g: Nutrients, grams: number): Nutrients {
  const out = emptyNutrients();
  for (const k of NUTRIENT_KEYS) out[k] = round((per100g[k] || 0) * (grams / 100), k === "iron" || k === "zinc" ? 2 : 1);
  return out;
}

export function sumNutrients(list: Nutrients[]): Nutrients {
  const out = emptyNutrients();
  for (const n of list) for (const k of NUTRIENT_KEYS) out[k] += n[k] || 0;
  for (const k of NUTRIENT_KEYS) out[k] = round(out[k], k === "iron" || k === "zinc" ? 2 : 1);
  return out;
}

export function round(v: number, dp = 0): number {
  const f = 10 ** dp;
  return Math.round((v + Number.EPSILON) * f) / f;
}

/** Result of scanning a non-food product (supplement, medicine, cream...). */
export interface ProductScanResult {
  kind: "product";
  product: import("./ai/schema").ProductInfo;
  reference: { name: string; category: string; ingredients: string; use: string } | null;
  is_demo: boolean;
}
