import { handle, HttpError, ok } from "@/lib/api";
import { endSession, requireUserId } from "@/lib/auth";
import { getRepo } from "@/lib/db";
import { targetsForProfile } from "@/lib/engine";

export const GET = handle(async () => {
  const userId = await requireUserId();
  const repo = getRepo();
  const user = await repo.findUserById(userId);
  if (!user) {
    await endSession();
    throw new HttpError(401, "Please sign in again.", "unauthorized");
  }
  const profile = await repo.getProfile(userId);
  return ok({
    user: { id: user.id, email: user.email, created_at: user.created_at },
    profile,
    targets: profile ? targetsForProfile(profile) : null,
    storage: repo.kind,
  });
});
