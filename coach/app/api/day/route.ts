import { handle, ok } from "@/lib/api";
import { requireUserId } from "@/lib/auth";
import { daySummary } from "@/lib/service";
import { dateSchema } from "@/lib/validation";

export const GET = handle(async (req: Request) => {
  const userId = await requireUserId();
  const date = dateSchema.parse(new URL(req.url).searchParams.get("date"));
  const { profile: _p, ...rest } = await daySummary(userId, date);
  return ok(rest);
});
