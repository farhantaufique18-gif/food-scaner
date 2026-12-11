import { handle, ok, readJson } from "@/lib/api";
import { requireUserId } from "@/lib/auth";
import { getRepo } from "@/lib/db";
import { calculateTargets, targetsForProfile } from "@/lib/engine";
import type { Profile } from "@/lib/types";
import { dateSchema, profileInputSchema } from "@/lib/validation";

export const PUT = handle(async (req: Request) => {
  const userId = await requireUserId();
  const body = await readJson(req);
  const input = profileInputSchema.parse(body);
  const today = dateSchema.safeParse(body?.today).success ? (body.today as string) : new Date().toISOString().slice(0, 10);
  const repo = getRepo();
  const previous = await repo.getProfile(userId);
  const auto = calculateTargets(input);

  // Recalculate automatically unless the user chose to set calories/macros by hand.
  const manual = input.manual_targets;
  const profile: Profile = {
    user_id: userId,
    name: input.name,
    weight: input.weight,
    height: input.height,
    age: input.age,
    sex: input.sex,
    activity_level: input.activity_level,
    goal: input.goal,
    dietary_preferences: input.dietary_preferences,
    allergies: Array.from(new Set(input.allergies.map((a) => a.toLowerCase()))),
    conditions: Array.from(new Set(input.conditions)),
    manual_targets: manual,
    calorie_target: manual ? input.calorie_target ?? auto.calorie_target : auto.calorie_target,
    protein_target: manual ? input.protein_target ?? auto.protein_target : auto.protein_target,
    carb_target: manual ? input.carb_target ?? auto.carb_target : auto.carb_target,
    fat_target: manual ? input.fat_target ?? auto.fat_target : auto.fat_target,
    fiber_target: manual ? input.fiber_target ?? auto.fiber_target : auto.fiber_target,
    updated_at: new Date().toISOString(),
  };
  const saved = await repo.saveProfile(userId, profile);
  if (!previous || previous.weight !== input.weight) await repo.saveWeight(userId, { user_id: userId, date: today, weight: input.weight });
  return ok({ profile: saved, targets: targetsForProfile(saved) });
});
