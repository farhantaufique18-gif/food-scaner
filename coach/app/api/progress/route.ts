import { handle, ok } from "@/lib/api";
import { requireUserId } from "@/lib/auth";
import { getRepo } from "@/lib/db";
import { targetsForProfile } from "@/lib/engine";
import { addDays, requireProfile, totalsOf } from "@/lib/service";
import { dateSchema } from "@/lib/validation";

export const GET = handle(async (req: Request) => {
  const userId = await requireUserId();
  const end = dateSchema.parse(new URL(req.url).searchParams.get("end"));
  const profile = await requireProfile(userId);
  const repo = getRepo();
  const start = addDays(end, -6);
  const [entries, weights] = await Promise.all([repo.listEntries(userId, start, end), repo.listWeights(userId, addDays(end, -89), end)]);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(start, i);
    const dayEntries = entries.filter((e) => e.date === date);
    return { date, logged: dayEntries.length > 0, totals: totalsOf(dayEntries) };
  });
  return ok({ days, weights, targets: targetsForProfile(profile), profile });
});
