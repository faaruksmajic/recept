import { z } from "zod";

type RawEnv = Record<string, string | undefined>;

/** Never true on Vercel or in a production build. */
function isLocalDev(raw: RawEnv): boolean {
  return !raw.VERCEL && raw.NODE_ENV !== "production";
}

/** Local-only shortcut that skips the password sign-in. */
export function isDevBypassAllowed(raw: RawEnv = process.env): boolean {
  return isLocalDev(raw) && raw.AUTH_DEV_BYPASS === "1";
}

const authSchema = z.object({
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
  APP_PASSWORD: z.string().min(8, "APP_PASSWORD must be at least 8 characters"),
});

export type AppEnv = {
  /** `memory` also means the fake meal recognizer: local runs and tests never call the AI. */
  store: "postgres" | "memory";
  devBypass: boolean;
  AUTH_SECRET?: string;
  APP_PASSWORD?: string;
  DATABASE_URL?: string;
  ANTHROPIC_API_KEY?: string;
};

/** The Neon integration injects `DATABASE_URL`; `POSTGRES_URL` is accepted as a fallback. */
export function databaseUrl(raw: RawEnv = process.env): string | undefined {
  return raw.DATABASE_URL?.trim() || raw.POSTGRES_URL?.trim() || undefined;
}

export function parseEnv(raw: RawEnv = process.env): AppEnv {
  const devBypass = isDevBypassAllowed(raw);
  const wantsMemory = raw.DOMACA_STORE === "memory";

  if (wantsMemory && !isLocalDev(raw)) {
    throw new Error("DOMACA_STORE=memory is only allowed in local development, never on Vercel or in production");
  }

  const missing: string[] = [];
  let auth: z.infer<typeof authSchema> | undefined;
  if (!devBypass) {
    const parsed = authSchema.safeParse(raw);
    if (parsed.success) auth = parsed.data;
    else missing.push(...parsed.error.issues.map((i) => i.path.join(".")));
  }

  if (wantsMemory) {
    if (missing.length > 0) throw new Error(`Invalid environment: ${missing.join(", ")}`);
    return { store: "memory", devBypass, ...auth };
  }

  const url = databaseUrl(raw);
  if (!url) missing.push("DATABASE_URL");
  // Optional: without it the app runs and meal recognition reports itself unavailable.
  const apiKey = raw.ANTHROPIC_API_KEY?.trim() || undefined;

  if (missing.length > 0) throw new Error(`Invalid environment: ${missing.join(", ")}`);
  return { store: "postgres", devBypass, DATABASE_URL: url, ...(apiKey ? { ANTHROPIC_API_KEY: apiKey } : {}), ...auth };
}

let cached: AppEnv | undefined;

export function env(): AppEnv {
  if (!cached) cached = parseEnv();
  return cached;
}
