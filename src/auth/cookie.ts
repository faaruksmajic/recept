/**
 * Session cookie: `<expiryEpochSeconds>.<base64url HMAC-SHA256 of the expiry, AUTH_SECRET>`.
 * There is one user and no users table, so the cookie only proves that whoever
 * holds it signed in with the app password before it expired. Changing
 * AUTH_SECRET signs every device out. Only Web Crypto is used so the same code
 * verifies the cookie in the edge middleware and in Node server code.
 */

export const SESSION_COOKIE = "domaca_session";
export const SESSION_TTL_SECONDS = 365 * 24 * 60 * 60;

const encoder = new TextEncoder();

function base64url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64url(text: string): Uint8Array<ArrayBuffer> | undefined {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) return undefined;
  const padded = text.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (text.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(new ArrayBuffer(binary.length));
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return undefined;
  }
}

async function hmacKey(secret: string, usage: KeyUsage): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [usage]);
}

/** Expiry in Unix seconds for a session that starts now. */
export function sessionExpiry(now: number = Date.now()): number {
  return Math.floor(now / 1000) + SESSION_TTL_SECONDS;
}

/** `expiry` is in Unix seconds. */
export async function signSession(expiry: number, secret: string): Promise<string> {
  const payload = String(expiry);
  const key = await hmacKey(secret, "sign");
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return `${payload}.${base64url(new Uint8Array(signature))}`;
}

/** True for a well-formed cookie whose signature matches `secret` and whose expiry is in the future. */
export async function verifySession(
  value: string | undefined,
  secret: string | undefined,
  now: number = Date.now(),
): Promise<boolean> {
  if (!value || !secret) return false;
  const parts = value.split(".");
  if (parts.length !== 2) return false;
  const [expiryText, signatureText] = parts;
  if (!/^\d{1,12}$/.test(expiryText)) return false;
  if (Number(expiryText) * 1000 <= now) return false;
  const signature = fromBase64url(signatureText);
  if (!signature) return false;
  const key = await hmacKey(secret, "verify");
  // `verify` compares in constant time; comparing strings ourselves would not.
  return crypto.subtle.verify("HMAC", key, signature, encoder.encode(expiryText));
}
