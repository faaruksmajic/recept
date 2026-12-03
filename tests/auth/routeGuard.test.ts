import { describe, expect, it } from "vitest";
import { decide, SIGN_IN_PATH } from "@/auth/routeGuard";

describe("route guard", () => {
  it("signs in at /prijava", () => {
    expect(SIGN_IN_PATH).toBe("/prijava");
  });

  it.each(["/prijava", "/manifest.webmanifest", "/icon", "/icon-192", "/icon-512", "/apple-icon", "/_next/static/chunks/main.js"])(
    "allows %s without a session",
    (path) => {
      expect(decide(path, false, false)).toBe("allow");
    },
  );

  it.each(["/", "/historija", "/profil", "/api/prepoznaj", "/prijavax", "/icon-1024"])(
    "redirects %s to sign-in without a session",
    (path) => {
      expect(decide(path, false, false)).toBe("redirect");
    },
  );

  it("allows every path with a valid session", () => {
    expect(decide("/", true, false)).toBe("allow");
    expect(decide("/profil", true, false)).toBe("allow");
  });

  it("allows every path with the local dev bypass", () => {
    expect(decide("/", false, true)).toBe("allow");
  });
});
