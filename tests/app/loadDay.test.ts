import { beforeEach, describe, expect, it, vi } from "vitest";

const goal = (validFrom: string, kcal: number) => ({ validFrom, kcal, protein: 180, carbs: 200, fat: 60, manual: [] });

const item = (kcal: number) => ({ dishId: null, name: "Burek", unit: "komad", quantity: 1, kcal, protein: 10, carbs: 30, fat: 20 });

async function load() {
  const { loadDay } = await import("@/components/day/loadDay");
  const { getStore } = await import("@/store");
  return { loadDay, store: getStore() };
}

describe("loadDay", () => {
  beforeEach(async () => {
    vi.resetModules();
    vi.unstubAllEnvs();
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DOMACA_STORE", "memory");
    vi.stubEnv("AUTH_DEV_BYPASS", "1");
    const { resetMemoryStore } = await import("@/store/memory");
    resetMemoryStore();
  });

  it("shows an earlier day with the goal valid then, even after the goal changed", async () => {
    const { loadDay, store } = await load();
    await store.addGoalVersion(goal("2026-11-01", 2200));
    await store.addGoalVersion(goal("2026-12-01", 1900));
    await store.addMeal({ eatenAt: "2026-11-20T12:00:00.000Z", type: "rucak", items: [item(700)] });

    const earlier = await loadDay("2026-11-20");
    expect(earlier.goal?.kcal).toBe(2200);
    expect(earlier.eaten.kcal).toBe(700);
    expect(earlier.left?.kcal).toBe(1500);
    expect((await loadDay("2026-12-02")).goal?.kcal).toBe(1900);
  });

  it("an empty day has nothing eaten and the whole goal left", async () => {
    const { loadDay, store } = await load();
    await store.addGoalVersion(goal("2026-11-01", 2200));
    const day = await loadDay("2026-11-05");
    expect(day.meals).toEqual([]);
    expect(day.eaten).toEqual({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
    expect(day.left).toEqual({ kcal: 2200, protein: 180, carbs: 200, fat: 60 });
  });

  it("goes negative once the goal is exceeded", async () => {
    const { loadDay, store } = await load();
    await store.addGoalVersion(goal("2026-11-01", 1000));
    await store.addMeal({ eatenAt: "2026-11-05T12:00:00.000Z", type: "rucak", items: [item(700), item(550)] });
    expect((await loadDay("2026-11-05")).left?.kcal).toBe(-250);
  });

  it("has no goal for a day before the first goal", async () => {
    const { loadDay, store } = await load();
    await store.addGoalVersion(goal("2026-11-01", 2200));
    const day = await loadDay("2026-10-31");
    expect(day.goal).toBeNull();
    expect(day.left).toBeNull();
  });
});
