// Small helpers so every API route returns consistent JSON errors and never crashes.
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthConfigError, UnauthorizedError } from "./auth";
import { ConfigError } from "./db";

export class HttpError extends Error {
  constructor(public status: number, message: string, public code = "error") {
    super(message);
  }
}

export function ok(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      return errorResponse(e);
    }
  };
}

export function errorResponse(e: unknown) {
  if (e instanceof HttpError) return ok({ error: e.message, code: e.code }, e.status);
  if (e instanceof UnauthorizedError) return ok({ error: e.message, code: "unauthorized" }, 401);
  if (e instanceof ZodError) {
    const first = e.issues[0];
    return ok({ error: `Please check ${first?.path.join(".") || "your input"}: ${first?.message}`, code: "invalid_input" }, 400);
  }
  if (e instanceof ConfigError || e instanceof AuthConfigError) {
    console.error("[config]", e.message);
    return ok({ error: e.message, code: "not_configured" }, 503);
  }
  console.error("[api]", e);
  return ok({ error: "Something went wrong on our side. Please try again.", code: "server_error" }, 500);
}

export async function readJson(req: Request) {
  try {
    return await req.json();
  } catch {
    throw new HttpError(400, "Invalid request body.", "invalid_input");
  }
}
