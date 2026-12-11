// Email + password auth with a signed, httpOnly session cookie.
import bcrypt from "bcryptjs";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";

const COOKIE = "fc_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new AuthConfigError("AUTH_SECRET is missing or too short (min 16 characters).");
  return new TextEncoder().encode(s);
}

export class AuthConfigError extends Error {}
export class UnauthorizedError extends Error {}

export const hashPassword = (pw: string) => bcrypt.hash(pw, 10);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

export async function startSession(userId: string) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** Returns the signed-in user's id, or throws UnauthorizedError. */
export async function requireUserId(): Promise<string> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) throw new UnauthorizedError("Please sign in.");
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (!payload.sub) throw new Error();
    return payload.sub;
  } catch (e) {
    if (e instanceof AuthConfigError) throw e;
    throw new UnauthorizedError("Your session expired. Please sign in again.");
  }
}
