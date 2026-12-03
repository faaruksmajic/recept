import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));

describe("recognizeMealAction", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DOMACA_STORE", "memory");
  });

  it("refuses without a valid session before recognizing anything", async () => {
    vi.stubEnv("AUTH_SECRET", "s".repeat(32));
    vi.stubEnv("APP_PASSWORD", "lozinka123");
    const { recognizeMealAction } = await import("@/app/dodaj/actions");
    const form = new FormData();
    form.set("text", "grah");
    await expect(recognizeMealAction(form)).rejects.toThrow(/prijavljeni/);
  });

  it("rejects an image over the size limit with its own error", async () => {
    vi.stubEnv("AUTH_DEV_BYPASS", "1");
    const { recognizeMealAction } = await import("@/app/dodaj/actions");
    const { MAX_IMAGE_BYTES } = await import("@/ai/limits");
    const form = new FormData();
    form.set("image", new File([new Uint8Array(MAX_IMAGE_BYTES + 1)], "tanjir.jpg", { type: "image/jpeg" }));
    expect(await recognizeMealAction(form)).toEqual({ ok: false, error: "too_large" });
  });

  it("returns priced items for a sentence", async () => {
    vi.stubEnv("AUTH_DEV_BYPASS", "1");
    const { recognizeMealAction } = await import("@/app/dodaj/actions");
    const form = new FormData();
    form.set("text", "grah i dva hljeba");
    const result = await recognizeMealAction(form);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.items.map((i) => [i.dishId, i.quantity, i.inBase])).toEqual([
      ["grah-sa-suhim-mesom", 1, true],
      ["hljeb", 2, true],
    ]);
  });
});
