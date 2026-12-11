// Server-side business logic shared by API routes.
import { HttpError } from "./api";
import { getRepo } from "./db";
import { targetsForProfile } from "./engine";
import type { FoodEntry, FoodItem, MealType, Nutrients, Profile } from "./types";
import { NUTRIENT_KEYS, round, scaleNutrients, sumNutrients } from "./types";

export async function requireProfile(userId: string): Promise<Profile> {
  const p = await getRepo().getProfile(userId);
  if (!p) throw new HttpError(409, "Please finish your profile first.", "profile_missing");
  return p;
}

export function totalsOf(entries: Nutrients[]): Nutrients {
  return sumNutrients(entries.map((e) => Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, e[k]])) as unknown as Nutrients));
}

export function itemsTotals(items: FoodItem[]) {
  return sumNutrients(items.map((i) => scaleNutrients(i.per100g, i.grams)));
}

/** Builds a food entry; totals are always recomputed on the server from the items. */
export function buildEntry(opts: {
  id?: string;
  userId: string;
  date: string;
  mealType: MealType;
  items: FoodItem[];
  foodName?: string;
  createdAt?: string;
}): FoodEntry {
  const totals = itemsTotals(opts.items);
  const grams = round(opts.items.reduce((s, i) => s + i.grams, 0));
  const sources = Array.from(new Set(opts.items.map((i) => i.source)));
  const conf = opts.items.reduce((s, i) => s + i.confidence * i.grams, 0) / Math.max(1, grams);
  return {
    id: opts.id ?? crypto.randomUUID(),
    user_id: opts.userId,
    date: opts.date,
    meal_type: opts.mealType,
    food_name: (opts.foodName?.trim() || opts.items.map((i) => i.name).join(", ")).slice(0, 200),
    portion: opts.items.map((i) => `${i.name} ${Math.round(i.grams)} g`).join(" + ").slice(0, 300),
    estimated_weight: grams,
    ...totals,
    confidence: round(conf, 2),
    source: sources.join("+"),
    items: opts.items,
    created_at: opts.createdAt ?? new Date().toISOString(),
  };
}

export async function daySummary(userId: string, date: string) {
  const repo = getRepo();
  const profile = await requireProfile(userId);
  const entries = await repo.listEntries(userId, date, date);
  return { date, profile, targets: targetsForProfile(profile), entries, totals: totalsOf(entries) };
}

export function addDays(date: string, n: number) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
