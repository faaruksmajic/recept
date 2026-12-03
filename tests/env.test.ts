import { describe, expect, it } from "vitest";
import { parseEnv } from "@/env";

const auth = { AUTH_SECRET: "x".repeat(32), APP_PASSWORD: "lozinka123" };

describe("parseEnv", () => {
  it("starts in production without ANTHROPIC_API_KEY, so the app runs with manual entry only", () => {
    expect(parseEnv({ NODE_ENV: "production", DATABASE_URL: "postgres://db", ...auth })).toEqual({
      store: "postgres",
      devBypass: false,
      DATABASE_URL: "postgres://db",
      ...auth,
    });
  });

  it("loads without database, password or API key for local dev with the bypass and memory store", () => {
    expect(parseEnv({ NODE_ENV: "development", DOMACA_STORE: "memory", AUTH_DEV_BYPASS: "1" })).toEqual({
      store: "memory",
      devBypass: true,
    });
  });

  it("refuses the memory store on Vercel", () => {
    expect(() => parseEnv({ VERCEL: "1", DOMACA_STORE: "memory", ...auth })).toThrow(/only allowed in local/);
  });

  it("ignores the auth bypass in production", () => {
    expect(() =>
      parseEnv({ NODE_ENV: "production", AUTH_DEV_BYPASS: "1", DATABASE_URL: "postgres://db" }),
    ).toThrow(/AUTH_SECRET/);
  });

  it("returns the full production config", () => {
    expect(
      parseEnv({ NODE_ENV: "production", DATABASE_URL: "postgres://db", ANTHROPIC_API_KEY: "k", ...auth }),
    ).toEqual({ store: "postgres", devBypass: false, DATABASE_URL: "postgres://db", ANTHROPIC_API_KEY: "k", ...auth });
  });
});
