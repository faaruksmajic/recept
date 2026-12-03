import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AddMealFlow } from "@/components/meal/AddMealFlow";
import type { Dish } from "@/store/types";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));

const cevapi: Dish = { id: "cevapi", name: "Ćevapi", altNames: [], unit: "porcija", gramsPerUnit: 250, source: "test", kcal: 600, protein: 35, carbs: 40, fat: 32 };

describe("adding a meal when recognition is not available", () => {
  it("opens on the dish list with a one-line note instead of photo and sentence", () => {
    const html = renderToStaticMarkup(<AddMealFlow dishes={[cevapi]} day={null} recognitionAvailable={false} />);
    expect(html).toContain("Prepoznavanje slikom još nije uključeno — izaberi jela s liste.");
    expect(html).toContain("Pretraži jela");
    expect(html).toContain("Ćevapi");
    expect(html).not.toContain("Slikaj tanjir");
    expect(html).not.toContain("Šta si jeo?");
  });

  it("shows photo and sentence first when recognition is available", () => {
    const html = renderToStaticMarkup(<AddMealFlow dishes={[cevapi]} day={null} recognitionAvailable />);
    expect(html).toContain("Slikaj tanjir");
    expect(html).not.toContain("još nije uključeno");
  });
});

describe("isRecognitionAvailable", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
    vi.stubEnv("AUTH_SECRET", "s".repeat(32));
    vi.stubEnv("APP_PASSWORD", "lozinka123");
  });

  it("is on with the in-memory store, which uses the fake recognizer", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DOMACA_STORE", "memory");
    const { isRecognitionAvailable } = await import("@/ai");
    expect(isRecognitionAvailable()).toBe(true);
  });

  it("is off in production without an AI key and on with one", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DATABASE_URL", "postgres://u:p@localhost/db");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect((await import("@/ai")).isRecognitionAvailable()).toBe(false);

    vi.resetModules();
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-test");
    expect((await import("@/ai")).isRecognitionAvailable()).toBe(true);
  });
});
