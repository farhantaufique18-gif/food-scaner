import { handle, ok, readJson } from "@/lib/api";
import { requireUserId } from "@/lib/auth";
import { getRepo } from "@/lib/db";
import { requireProfile } from "@/lib/service";
import { weightInputSchema } from "@/lib/validation";

export const POST = handle(async (req: Request) => {
  const userId = await requireUserId();
  const profile = await requireProfile(userId);
  const input = weightInputSchema.parse(await readJson(req));
  const repo = getRepo();
  const log = await repo.saveWeight(userId, { user_id: userId, ...input });
  // Keep the profile weight current so targets follow the user's latest weight.
  if (input.date >= new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10)) {
    await repo.saveProfile(userId, { ...profile, weight: input.weight });
  }
  return ok({ log }, 201);
});
