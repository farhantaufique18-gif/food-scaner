import { z } from "zod";
import { ACTIVITY_LEVELS, CONDITIONS, DIETS, GOALS, MEAL_TYPES, SEXES } from "./types";

export const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(200),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
});

export const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

export const profileInputSchema = z.object({
  name: z.string().trim().max(60).default(""),
  weight: z.coerce.number().min(25, "Weight must be 25–300 kg").max(300, "Weight must be 25–300 kg"),
  height: z.coerce.number().min(100, "Height must be 100–250 cm").max(250, "Height must be 100–250 cm"),
  age: z.coerce.number().int().min(18, "This app is for adults (18+)").max(100),
  sex: z.enum(SEXES),
  activity_level: z.enum(ACTIVITY_LEVELS),
  goal: z.enum(GOALS),
  dietary_preferences: z.enum(DIETS).default("none"),
  allergies: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
  conditions: z.array(z.enum(CONDITIONS)).max(CONDITIONS.length).default([]),
  manual_targets: z.boolean().default(false),
  calorie_target: z.coerce.number().int().min(1000).max(6000).optional(),
  protein_target: z.coerce.number().int().min(20).max(400).optional(),
  carb_target: z.coerce.number().int().min(20).max(900).optional(),
  fat_target: z.coerce.number().int().min(15).max(300).optional(),
  fiber_target: z.coerce.number().int().min(10).max(80).optional(),
});

const n = z.coerce.number().min(0).max(100000);
export const nutrientsSchema = z.object({
  calories: n, protein: n, carbs: n, fat: n, fiber: n, sugar: n, saturated_fat: n, cholesterol: n,
  sodium: n, potassium: n, calcium: n, iron: n, magnesium: n, zinc: n, phosphorus: n,
});

export const foodItemSchema = z.object({
  name: z.string().trim().min(1).max(120),
  grams: z.coerce.number().positive("Portion must be more than 0 g").max(5000, "Portion is too large"),
  per100g: nutrientsSchema,
  source: z.enum(["usda", "label", "ai_estimate", "manual"]),
  source_detail: z.string().max(300).default(""),
  confidence: z.coerce.number().min(0).max(1).default(1),
  ingredients: z.array(z.string().max(80)).max(30).optional(),
  purine_level: z.enum(["low", "moderate", "high", "unknown"]).optional(),
});

export const entryInputSchema = z.object({
  date: dateSchema,
  meal_type: z.enum(MEAL_TYPES),
  items: z.array(foodItemSchema).min(1, "Add at least one food").max(20),
  food_name: z.string().trim().max(200).optional(),
});

export const weightInputSchema = z.object({ date: dateSchema, weight: z.coerce.number().min(25).max(300) });
