import { handle, ok, readJson } from "@/lib/api";
import { requireUserId } from "@/lib/auth";
import { getRepo } from "@/lib/db";
import { buildEntry, requireProfile } from "@/lib/service";
import type { FoodItem } from "@/lib/types";
import { entryInputSchema } from "@/lib/validation";

export const POST = handle(async (req: Request) => {
  const userId = await requireUserId();
  await requireProfile(userId);
  const input = entryInputSchema.parse(await readJson(req));
  const entry = buildEntry({ userId, date: input.date, mealType: input.meal_type, items: input.items as FoodItem[], foodName: input.food_name });
  return ok({ entry: await getRepo().saveEntry(userId, entry) }, 201);
});
