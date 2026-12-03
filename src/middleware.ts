import { type NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/auth/cookie";
import { decide, SIGN_IN_PATH } from "@/auth/routeGuard";
import { env, isDevBypassAllowed } from "@/env";

/**
 * With the local dev bypass every route is open; otherwise the signed session
 * cookie decides. Server actions check the session again themselves
 * (`requireSession`), so this is only the first line.
 */
export default async function middleware(req: NextRequest): Promise<NextResponse> {
  if (isDevBypassAllowed()) return NextResponse.next();

  const cookie = req.cookies.get(SESSION_COOKIE)?.value;
  const isAuthenticated = await verifySession(cookie, env().AUTH_SECRET);
  if (decide(req.nextUrl.pathname, isAuthenticated, false) === "allow") return NextResponse.next();

  return NextResponse.redirect(new URL(SIGN_IN_PATH, req.nextUrl.origin));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
