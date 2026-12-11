// Calorie, macro, mineral and disease-limit engine. All results are ESTIMATES.
import type { ActivityLevel, Condition, Goal, Profile, Sex, Targets } from "./types";
import { round } from "./types";

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export interface BodyInput {
  weight: number;
  height: number;
  age: number;
  sex: Sex;
  activity_level: ActivityLevel;
  goal: Goal;
  conditions: Condition[];
}

/** Mifflin–St Jeor equation. */
export function bmr({ weight, height, age, sex }: Pick<BodyInput, "weight" | "height" | "age" | "sex">): number {
  return 10 * weight + 6.25 * height - 5 * age + (sex === "male" ? 5 : -161);
}

export function bmi(weight: number, heightCm: number): number {
  const m = heightCm / 100;
  return weight / (m * m);
}

const has = (c: Condition[], ...any: Condition[]) => any.some((x) => c.includes(x));

/** Calculates every daily target from the profile. Disease conditions tighten the limits. */
export function calculateTargets(p: BodyInput): Targets {
  const notes: string[] = [];
  const b = bmr(p);
  const tdee = b * ACTIVITY_FACTORS[p.activity_level];

  // Goal: moderate, non-extreme changes.
  let calories = tdee;
  if (p.goal === "lose") {
    calories = tdee - Math.min(500, tdee * 0.2);
    const floor = p.sex === "male" ? 1500 : 1200;
    if (calories < floor) {
      calories = floor;
      notes.push(`Calories kept at a safe minimum of ${floor} kcal.`);
    }
  } else if (p.goal === "gain") {
    calories = tdee + 300;
  }
  calories = Math.round(calories / 10) * 10;

  // Protein: use an adjusted weight when BMI > 30 so targets stay realistic.
  const bodyBmi = bmi(p.weight, p.height);
  const refWeight = bodyBmi > 30 ? 25 * (p.height / 100) ** 2 + 0.25 * (p.weight - 25 * (p.height / 100) ** 2) : p.weight;
  let proteinPerKg = p.goal === "maintain" ? 1.2 : 1.6;
  if (has(p.conditions, "kidney_disease")) {
    proteinPerKg = 0.8;
    notes.push("Kidney disease: protein kept at 0.8 g/kg. Follow your nephrologist's exact limit.");
  }
  const protein = Math.round(Math.min(refWeight * proteinPerKg, (calories * 0.35) / 4));

  // Carbs: lower share for blood-sugar conditions.
  const carbShareCap = has(p.conditions, "diabetes", "prediabetes", "pcos") ? 0.4 : 0.55;
  if (carbShareCap < 0.55) notes.push("Blood-sugar condition: carbs capped at 40% of calories.");
  let fat = Math.round((calories * 0.3) / 9);
  let carbs = Math.round((calories - protein * 4 - fat * 9) / 4);
  const carbCap = Math.round((calories * carbShareCap) / 4);
  if (carbs > carbCap) {
    carbs = carbCap;
    fat = Math.round((calories - protein * 4 - carbs * 4) / 9);
  }

  const fiber = Math.max(25, Math.round((calories / 1000) * 14));

  // Daily limits.
  const sugarLimit = has(p.conditions, "diabetes", "prediabetes", "fatty_liver", "pcos")
    ? Math.max(20, Math.round((calories * 0.05) / 4))
    : Math.round((calories * 0.1) / 4);
  const heart = has(p.conditions, "high_cholesterol", "heart_disease");
  const satFatLimit = Math.round((calories * (heart ? 0.06 : 0.1)) / 9);
  const cholesterolLimit = heart ? 200 : 300;
  let sodiumLimit = 2300;
  if (has(p.conditions, "kidney_disease")) sodiumLimit = 2000;
  if (has(p.conditions, "hypertension", "heart_disease")) sodiumLimit = 1500;
  const ckd = has(p.conditions, "kidney_disease");
  if (ckd) notes.push("Kidney disease: potassium and phosphorus limits are general — your doctor may set different ones.");

  // Mineral goals (adult RDA / AI, US National Academies).
  const male = p.sex === "male";
  let calcium = 1000;
  if ((!male && p.age > 50) || (male && p.age > 70) || has(p.conditions, "osteoporosis")) calcium = 1200;
  const iron = !male && p.age <= 50 ? 18 : 8;
  if (has(p.conditions, "anemia")) notes.push("Anemia: iron-rich foods are highlighted. Take iron supplements only as your doctor advises.");
  const magnesium = male ? (p.age <= 30 ? 400 : 420) : p.age <= 30 ? 310 : 320;

  return {
    bmr: Math.round(b),
    tdee: Math.round(tdee),
    calorie_target: calories,
    protein_target: protein,
    carb_target: carbs,
    fat_target: fat,
    fiber_target: fiber,
    sugar_limit: sugarLimit,
    saturated_fat_limit: satFatLimit,
    cholesterol_limit: cholesterolLimit,
    sodium_limit: sodiumLimit,
    potassium_limit: ckd ? 2000 : null,
    phosphorus_limit: ckd ? 800 : null,
    potassium_goal: male ? 3400 : 2600,
    calcium_goal: calcium,
    iron_goal: iron,
    magnesium_goal: magnesium,
    zinc_goal: male ? 11 : 8,
    phosphorus_goal: 700,
    notes,
  };
}

/** Targets for a saved profile, honouring manual overrides of calories/macros. */
export function targetsForProfile(profile: Profile): Targets {
  const t = calculateTargets(profile);
  if (profile.manual_targets) {
    t.calorie_target = profile.calorie_target;
    t.protein_target = profile.protein_target;
    t.carb_target = profile.carb_target;
    t.fat_target = profile.fat_target;
    t.fiber_target = profile.fiber_target;
  }
  return t;
}

export function describeGoal(goal: Goal, t: Targets): string {
  if (goal === "lose") return `About ${round(t.tdee - t.calorie_target)} kcal/day below maintenance (≈0.3–0.5 kg per week).`;
  if (goal === "gain") return `About ${round(t.calorie_target - t.tdee)} kcal/day above maintenance for slow, lean gain.`;
  return "Calories set around your estimated maintenance needs.";
}
