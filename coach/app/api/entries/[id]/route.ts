import { handle, HttpError, ok, readJson } from "@/lib/api";
import { requireUserId } from "@/lib/auth";
import { getRepo } from "@/lib/db";
import { buildEntry } from "@/lib/service";
import type { FoodItem } from "@/lib/types";
import { entryInputSchema } from "@/lib/validation";
import { z } from "zod";

const idSchema = z.string().uuid("Invalid entry id");
type Ctx = { params: Promise<{ id: string }> };

export const PUT = handle(async (req: Request, ctx: Ctx) => {
  const userId = await requireUserId();
  const id = idSchema.parse((await ctx.params).id);
  const repo = getRepo();
  const existing = await repo.getEntry(userId, id);
  if (!existing) throw new HttpError(404, "This food entry no longer exists.", "not_found");
  const input = entryInputSchema.parse(await readJson(req));
  const entry = buildEntry({ id, userId, date: input.date, mealType: input.meal_type, items: input.items as FoodItem[], foodName: input.food_name, createdAt: existing.created_at });
  return ok({ entry: await repo.saveEntry(userId, entry) });
});

export const DELETE = handle(async (_req: Request, ctx: Ctx) => {
  const userId = await requireUserId();
  const id = idSchema.parse((await ctx.params).id);
  if (!(await getRepo().deleteEntry(userId, id))) throw new HttpError(404, "This food entry no longer exists.", "not_found");
  return ok({ ok: true });
});
