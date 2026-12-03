export const SIGN_IN_PATH = "/prijava";

/**
 * Open without a session: the sign-in page, Next's own assets, and the
 * manifest and icons, which phones fetch without the cookie when the app is
 * added to the home screen.
 */
const PUBLIC_FILES = new Set(["/manifest.webmanifest", "/icon", "/icon-192", "/icon-512", "/apple-icon", "/favicon.ico"]);

function isUnder(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function isPublic(pathname: string): boolean {
  return isUnder(pathname, SIGN_IN_PATH) || isUnder(pathname, "/_next") || PUBLIC_FILES.has(pathname);
}

/** Route protection decision used by the middleware. */
export function decide(pathname: string, isAuthenticated: boolean, devBypass: boolean): "allow" | "redirect" {
  if (devBypass || isAuthenticated || isPublic(pathname)) return "allow";
  return "redirect";
}
