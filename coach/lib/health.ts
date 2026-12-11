// Disease-aware meal checks: turns a meal's nutrients into alerts, a better portion and advice.
import type { Condition, FoodItem, HealthAlert, MealType, Nutrients, Profile, Targets } from "./types";
import { round } from "./types";

export const CONDITION_INFO: Record<Condition, { label: string; hindi: string; watches: string }> = {
  diabetes: { label: "Diabetes", hindi: "डायबिटीज़ / शुगर", watches: "carbs, sugar" },
  prediabetes: { label: "Prediabetes", hindi: "प्री-डायबिटीज़", watches: "carbs, sugar" },
  hypertension: { label: "High blood pressure", hindi: "हाई BP", watches: "sodium (salt)" },
  high_cholesterol: { label: "High cholesterol", hindi: "हाई कोलेस्ट्रॉल", watches: "saturated fat, cholesterol" },
  heart_disease: { label: "Heart disease", hindi: "दिल की बीमारी", watches: "salt, saturated fat, cholesterol" },
  kidney_disease: { label: "Chronic kidney disease", hindi: "किडनी की बीमारी", watches: "sodium, potassium, phosphorus, protein" },
  fatty_liver: { label: "Fatty liver", hindi: "फैटी लिवर", watches: "sugar, saturated fat, calories" },
  gout: { label: "Gout / high uric acid", hindi: "गठिया / यूरिक एसिड", watches: "high-purine foods" },
  pcos: { label: "PCOS", hindi: "PCOS", watches: "carbs, sugar" },
  anemia: { label: "Anemia (low iron)", hindi: "खून की कमी", watches: "iron (more is better)" },
  osteoporosis: { label: "Osteoporosis / weak bones", hindi: "हड्डियाँ कमज़ोर", watches: "calcium (more is better)" },
};

/** Share of a daily allowance one meal may take. */
const MEAL_SHARE: Record<MealType, number> = { breakfast: 0.3, lunch: 0.35, dinner: 0.35, snack: 0.15 };

export interface MealCheck {
  alerts: HealthAlert[];
  /** Grams that keep every limit within a fair share for this meal (null when the portion is fine). */
  better_portion_grams: number | null;
  better_portion_reason: string | null;
  recommendation: string;
  verdict: "danger" | "warning" | "good";
}

interface Limit {
  key: keyof Nutrients;
  daily: number;
  label: string;
  unit: string;
  conditions: Condition[];
  why: string;
}

const has = (c: Condition[], ...any: Condition[]) => any.some((x) => c.includes(x));

export function checkMeal(opts: {
  meal: Nutrients;
  grams: number;
  items: FoodItem[];
  profile: Profile;
  targets: Targets;
  consumedToday: Nutrients;
  mealType: MealType;
  allergenFlags?: string[];
  dietConflicts?: string[];
}): MealCheck {
  const { meal, grams, items, profile, targets: t, consumedToday, mealType } = opts;
  const c = profile.conditions;
  const share = MEAL_SHARE[mealType];
  const alerts: HealthAlert[] = [];

  for (const a of opts.allergenFlags ?? []) {
    alerts.push({ level: "danger", condition: "allergy", title: "Allergy alert", message: a });
  }
  for (const d of opts.dietConflicts ?? []) {
    alerts.push({ level: "warning", condition: "diet", title: "Diet preference", message: d });
  }

  const limits: Limit[] = [
    { key: "sodium", daily: t.sodium_limit, label: "Sodium (salt)", unit: "mg", conditions: c.filter((x) => ["hypertension", "heart_disease", "kidney_disease"].includes(x)), why: "raises blood pressure" },
    { key: "sugar", daily: t.sugar_limit, label: "Sugar", unit: "g", conditions: c.filter((x) => ["diabetes", "prediabetes", "fatty_liver", "pcos"].includes(x)), why: "spikes blood sugar" },
    { key: "saturated_fat", daily: t.saturated_fat_limit, label: "Saturated fat", unit: "g", conditions: c.filter((x) => ["high_cholesterol", "heart_disease", "fatty_liver"].includes(x)), why: "raises LDL cholesterol" },
    { key: "cholesterol", daily: t.cholesterol_limit, label: "Cholesterol", unit: "mg", conditions: c.filter((x) => ["high_cholesterol", "heart_disease"].includes(x)), why: "adds to blood cholesterol" },
  ];
  if (t.potassium_limit) limits.push({ key: "potassium", daily: t.potassium_limit, label: "Potassium", unit: "mg", conditions: ["kidney_disease"], why: "builds up when kidneys are weak" });
  if (t.phosphorus_limit) limits.push({ key: "phosphorus", daily: t.phosphorus_limit, label: "Phosphorus", unit: "mg", conditions: ["kidney_disease"], why: "weakens bones and heart when kidneys are weak" });

  let factor = 1;
  let limitingReason: string | null = null;
  const tighten = (allowed: number, actual: number, reason: string) => {
    if (actual > 0 && allowed / actual < factor) {
      factor = allowed / actual;
      limitingReason = reason;
    }
  };

  for (const l of limits) {
    const v = meal[l.key];
    if (!v) continue;
    const mealShare = v / l.daily;
    const after = (consumedToday[l.key] || 0) + v;
    const disease = l.conditions.length > 0;
    const who = disease ? l.conditions.map((x) => CONDITION_INFO[x].label).join(", ") : null;
    const dangerAt = disease ? share * 1.3 : 0.6;
    const warnAt = disease ? share : 0.4;
    if (mealShare >= dangerAt || (after > l.daily && disease)) {
      alerts.push({
        level: "danger",
        condition: disease ? l.conditions[0] : "general",
        title: `${l.label}: ${round(v)} ${l.unit} — too much${who ? ` for ${who}` : ""}`,
        message: `This is ${Math.round(mealShare * 100)}% of your daily limit (${l.daily} ${l.unit}) in one ${mealType}. ${capitalize(l.why)}.${after > l.daily ? ` With today's food you would reach ${round(after)} ${l.unit} — over the limit.` : ""} Eat less of this.`,
      });
    } else if (mealShare >= warnAt) {
      alerts.push({
        level: "warning",
        condition: disease ? l.conditions[0] : "general",
        title: `${l.label}: ${round(v)} ${l.unit} — on the high side`,
        message: `${Math.round(mealShare * 100)}% of your daily limit (${l.daily} ${l.unit}). Keep the rest of today low in ${l.label.toLowerCase()}.`,
      });
    }
    tighten(l.daily * (disease ? share : share * 1.5), v, `${l.label.toLowerCase()} limit`);
  }

  // Carbohydrate load per meal for blood-sugar conditions (common clinical range: 45–60 g per main meal).
  if (has(c, "diabetes", "prediabetes", "pcos")) {
    const maxCarb = mealType === "snack" ? 20 : 60;
    const warnCarb = mealType === "snack" ? 15 : 45;
    const netCarb = meal.carbs - meal.fiber;
    if (netCarb > maxCarb) {
      alerts.push({ level: "danger", condition: c.includes("diabetes") ? "diabetes" : c.includes("prediabetes") ? "prediabetes" : "pcos", title: `Carbs: ${round(meal.carbs)} g — can spike blood sugar`, message: `About ${round(netCarb)} g of digestible carbs in one ${mealType}. Aim for under ${maxCarb} g, and add protein or vegetables.` });
    } else if (netCarb > warnCarb) {
      alerts.push({ level: "warning", condition: c.includes("diabetes") ? "diabetes" : "prediabetes", title: `Carbs: ${round(meal.carbs)} g — moderate`, message: `Close to the upper range for one ${mealType}. Pair it with fibre or protein and check your sugar if you test.` });
    }
    tighten(maxCarb + meal.fiber, meal.carbs, "carbohydrate limit for your blood sugar");
  }

  // Protein load for kidney disease.
  if (c.includes("kidney_disease") && meal.protein > t.protein_target * (share + 0.1)) {
    alerts.push({ level: "warning", condition: "kidney_disease", title: `Protein: ${round(meal.protein)} g — high for kidney care`, message: `Your daily protein is about ${t.protein_target} g. Ask your nephrologist how much you should have.` });
  }

  // Gout: purine level comes from the AI's food knowledge (an estimate).
  if (c.includes("gout")) {
    const high = items.filter((i) => i.purine_level === "high").map((i) => i.name);
    if (high.length) alerts.push({ level: "danger", condition: "gout", title: "High-purine food — can trigger gout", message: `${high.join(", ")} ${high.length > 1 ? "are" : "is"} high in purines (AI estimate). Keep the portion small and drink water.` });
    const mod = items.filter((i) => i.purine_level === "moderate").map((i) => i.name);
    if (mod.length) alerts.push({ level: "warning", condition: "gout", title: "Moderate purines", message: `${mod.join(", ")}: fine in small portions (AI estimate).` });
  }

  // Calories for this meal.
  const calShare = meal.calories / t.calorie_target;
  const calAfter = consumedToday.calories + meal.calories;
  if (calShare > share * 1.6) {
    alerts.push({ level: "warning", condition: "general", title: `Calories: ${round(meal.calories)} kcal — a big meal`, message: `${Math.round(calShare * 100)}% of your daily ${t.calorie_target} kcal.${calAfter > t.calorie_target ? ` Today's total would be ${round(calAfter)} kcal — over target.` : ""}` });
  }
  tighten(t.calorie_target * share * 1.3, meal.calories, "calorie share for this meal");

  // Positive notes.
  if (c.includes("anemia") && meal.iron >= t.iron_goal * 0.25) alerts.push({ level: "good", condition: "anemia", title: `Good iron: ${meal.iron} mg`, message: "Helps your iron. Vitamin C (lemon, fruit) with it improves absorption; avoid tea right after." });
  if (c.includes("osteoporosis") && meal.calcium >= t.calcium_goal * 0.25) alerts.push({ level: "good", condition: "osteoporosis", title: `Good calcium: ${round(meal.calcium)} mg`, message: "Supports your bones." });
  if (c.includes("hypertension") && !t.potassium_limit && meal.potassium >= 700 && meal.sodium < 400) alerts.push({ level: "good", condition: "hypertension", title: "BP-friendly", message: "High potassium and low salt — good for blood pressure." });
  if (meal.fiber >= 8) alerts.push({ level: "good", condition: "general", title: `Good fibre: ${round(meal.fiber)} g`, message: "Fibre slows sugar absorption and keeps you full." });

  const verdict = alerts.some((a) => a.level === "danger") ? "danger" : alerts.some((a) => a.level === "warning") ? "warning" : "good";
  const better = factor < 0.95 && grams > 0 ? Math.max(10, Math.round((grams * factor) / 5) * 5) : null;

  return {
    alerts,
    better_portion_grams: better,
    better_portion_reason: better ? `Keeps you within your ${limitingReason}.` : null,
    recommendation: recommend(profile, t, meal, consumedToday, verdict),
    verdict,
  };
}

function recommend(p: Profile, t: Targets, meal: Nutrients, today: Nutrients, verdict: string): string {
  const remaining = t.calorie_target - today.calories - meal.calories;
  const proteinLeft = t.protein_target - today.protein - meal.protein;
  const parts: string[] = [];
  if (p.goal === "lose") {
    parts.push(remaining >= 0 ? `Fits your weight-loss plan: ${Math.round(remaining)} kcal left today after this.` : `This takes you ${Math.round(-remaining)} kcal over today's weight-loss target — choose a smaller portion or a lighter next meal.`);
  } else if (p.goal === "gain") {
    parts.push(remaining > 0 ? `Good for gaining: you still need about ${Math.round(remaining)} kcal today.` : "You reach today's calorie goal with this meal.");
  } else {
    parts.push(remaining >= 0 ? `Keeps you on maintenance: ${Math.round(remaining)} kcal left today.` : `${Math.round(-remaining)} kcal above maintenance today.`);
  }
  if (proteinLeft > 20) parts.push(`You still need about ${Math.round(proteinLeft)} g protein today — add dal, eggs, paneer, curd, chicken or fish later.`);
  if (verdict === "danger") parts.push("Because of your health conditions, eat a smaller portion of this or swap it.");
  return parts.join(" ");
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
