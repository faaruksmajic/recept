import { cookies } from "next/headers";
import { env, isDevBypassAllowed } from "@/env";
import { SESSION_COOKIE, sessionExpiry, signSession, verifySession } from "./cookie";

export class UnauthorizedError extends Error {
  constructor() {
    super("Niste prijavljeni. Prijavite se ponovo.");
    this.name = "UnauthorizedError";
  }
}

/**
 * Every server action, route handler and page that reads or changes data calls
 * this itself; the middleware is only the first line. Throws without a valid
 * session cookie; the local dev bypass lets everything through.
 */
export async function requireSession(): Promise<void> {
  if (isDevBypassAllowed()) return;
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await verifySession(cookie, env().AUTH_SECRET))) throw new UnauthorizedError();
}

/**
 * Sets the session cookie after a correct password. Deliberately not in a
 * "use server" file: every export there is callable from the browser.
 */
export async function startSession(): Promise<void> {
  const secret = env().AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set.");
  const expiry = sessionExpiry();
  (await cookies()).set(SESSION_COOKIE, await signSession(expiry, secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expiry * 1000),
  });
}
