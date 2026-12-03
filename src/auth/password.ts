import { createHash, timingSafeEqual } from "node:crypto";

/** Delay added to every failed attempt so guessing stays slow. */
export const WRONG_PASSWORD_DELAY_MS = 1000;

const sha256 = (text: string): Buffer => createHash("sha256").update(text, "utf8").digest();

/**
 * Compares the given password with `APP_PASSWORD` in constant time: both are
 * hashed first so the comparison never depends on their lengths.
 */
export function passwordMatches(given: string, expected: string | undefined): boolean {
  if (!expected) return false;
  return timingSafeEqual(sha256(given), sha256(expected));
}
