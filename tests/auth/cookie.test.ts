import { describe, expect, it } from "vitest";
import { SESSION_TTL_SECONDS, sessionExpiry, signSession, verifySession } from "@/auth/cookie";

const secret = "s".repeat(32);
const now = Date.UTC(2026, 11, 3, 12, 0, 0);

describe("session cookie", () => {
  it("lasts 365 days", () => {
    expect(SESSION_TTL_SECONDS).toBe(365 * 24 * 60 * 60);
    expect(sessionExpiry(now)).toBe(now / 1000 + 365 * 24 * 60 * 60);
  });

  it("verifies a correctly signed cookie that has not expired", async () => {
    const cookie = await signSession(sessionExpiry(now), secret);
    expect(await verifySession(cookie, secret, now)).toBe(true);
    // Still valid one second before the end of the year.
    expect(await verifySession(cookie, secret, now + (SESSION_TTL_SECONDS - 1) * 1000)).toBe(true);
  });

  it("rejects a cookie whose signature was altered", async () => {
    const cookie = await signSession(sessionExpiry(now), secret);
    const [expiry, signature] = cookie.split(".");
    const flipped = (signature[0] === "A" ? "B" : "A") + signature.slice(1);
    expect(await verifySession(`${expiry}.${flipped}`, secret, now)).toBe(false);
  });

  it("rejects a cookie whose expiry was pushed forward without re-signing", async () => {
    const cookie = await signSession(sessionExpiry(now), secret);
    const [expiry, signature] = cookie.split(".");
    expect(await verifySession(`${Number(expiry) + 1000}.${signature}`, secret, now)).toBe(false);
  });

  it("rejects a cookie signed with another secret", async () => {
    const cookie = await signSession(sessionExpiry(now), "o".repeat(32));
    expect(await verifySession(cookie, secret, now)).toBe(false);
  });

  it("rejects an expired cookie", async () => {
    const cookie = await signSession(sessionExpiry(now), secret);
    expect(await verifySession(cookie, secret, now + SESSION_TTL_SECONDS * 1000)).toBe(false);
  });

  it("rejects a missing cookie", async () => {
    expect(await verifySession(undefined, secret, now)).toBe(false);
  });
});
