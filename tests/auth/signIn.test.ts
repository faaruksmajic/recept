import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const jar = new Map<string, { value: string; options: unknown }>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)!.value } : undefined),
    set: (name: string, value: string, options: unknown) => jar.set(name, { value, options }),
  }),
}));

const redirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT ${url}`);
});
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }));

const SECRET = "t".repeat(32);
const PASSWORD = "tacna-lozinka";

function form(password: string): FormData {
  const data = new FormData();
  data.set("password", password);
  return data;
}

beforeEach(() => {
  vi.stubEnv("NODE_ENV", "test");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("AUTH_DEV_BYPASS", "");
  vi.stubEnv("DOMACA_STORE", "memory");
  vi.stubEnv("AUTH_SECRET", SECRET);
  vi.stubEnv("APP_PASSWORD", PASSWORD);
  jar.clear();
  redirect.mockClear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("sign-in action", () => {
  it("sets no cookie for a wrong password, waits before answering and shows an error", async () => {
    vi.useFakeTimers();
    const { signInAction } = await import("@/app/prijava/actions");
    const { WRONG_PASSWORD_DELAY_MS } = await import("@/auth/password");

    let settled = false;
    const result = signInAction({}, form("pogresna")).then((state) => {
      settled = true;
      return state;
    });
    await vi.advanceTimersByTimeAsync(WRONG_PASSWORD_DELAY_MS - 1);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);

    expect((await result).error).toBe("Pogrešna lozinka.");
    expect(jar.size).toBe(0);
    expect(redirect).not.toHaveBeenCalled();
  });

  it("sets a valid session cookie for the right password and goes to the home page", async () => {
    const { signInAction } = await import("@/app/prijava/actions");
    const { SESSION_COOKIE, verifySession } = await import("@/auth/cookie");

    await expect(signInAction({}, form(PASSWORD))).rejects.toThrow("NEXT_REDIRECT /");
    expect(redirect).toHaveBeenCalledWith("/");
    const cookie = jar.get(SESSION_COOKIE);
    expect(cookie).toBeDefined();
    expect(await verifySession(cookie!.value, SECRET)).toBe(true);
    expect(cookie!.options).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" });
  });
});

describe("requireSession", () => {
  it("refuses a request without a valid session cookie", async () => {
    const { requireSession, UnauthorizedError } = await import("@/auth/session");
    await expect(requireSession()).rejects.toBeInstanceOf(UnauthorizedError);
    jar.set("domaca_session", { value: "123.abc", options: {} });
    await expect(requireSession()).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it("accepts the cookie that sign-in set", async () => {
    const { signInAction } = await import("@/app/prijava/actions");
    const { requireSession } = await import("@/auth/session");
    await signInAction({}, form(PASSWORD)).catch(() => undefined);
    await expect(requireSession()).resolves.toBeUndefined();
  });
});
