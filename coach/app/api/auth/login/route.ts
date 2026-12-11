import { handle, HttpError, ok, readJson } from "@/lib/api";
import { startSession, verifyPassword } from "@/lib/auth";
import { getRepo } from "@/lib/db";
import { credentialsSchema } from "@/lib/validation";

export const POST = handle(async (req: Request) => {
  const { email, password } = credentialsSchema.parse(await readJson(req));
  const user = await getRepo().findUserByEmail(email);
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    throw new HttpError(401, "Wrong email or password.", "bad_credentials");
  }
  await startSession(user.id);
  return ok({ user: { id: user.id, email: user.email } });
});
