import { handle, HttpError, ok, readJson } from "@/lib/api";
import { hashPassword, startSession } from "@/lib/auth";
import { getRepo } from "@/lib/db";
import { credentialsSchema } from "@/lib/validation";

export const POST = handle(async (req: Request) => {
  const { email, password } = credentialsSchema.parse(await readJson(req));
  const repo = getRepo();
  if (await repo.findUserByEmail(email)) throw new HttpError(409, "An account with this email already exists. Please sign in.", "email_taken");
  let user;
  try {
    user = await repo.createUser(email, await hashPassword(password));
  } catch (e) {
    if (e instanceof Error && /EMAIL_TAKEN|unique|duplicate/i.test(e.message)) throw new HttpError(409, "An account with this email already exists.", "email_taken");
    throw e;
  }
  await startSession(user.id);
  return ok({ user: { id: user.id, email: user.email } }, 201);
});
