import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
const redirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT ${url}`);
});
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }));

const grah = {
  dishId: "grah-sa-suhim-mesom",
  name: "Grah sa suhim mesom",
  unit: "tanjir",
  quantity: 1,
  perUnit: { kcal: 420, protein: 24, carbs: 42, fat: 15.8 },
  saveToBase: false,
};

function edit(id: string, overrides: Record<string, unknown> = {}) {
  return { id, date: "2026-12-02", time: "13:00", type: "rucak", items: [grah], ...overrides };
}

async function load() {
  const actions = await import("@/app/obrok/[id]/actions");
  const { getStore } = await import("@/store");
  const store = getStore();
  // Stored values are a copy for the whole portion: one plate at 420 kcal.
  const meal = await store.addMeal({
    eatenAt: "2026-12-02T12:00:00.000Z",
    type: "rucak",
    items: [{ dishId: "grah-sa-suhim-mesom", name: "Grah sa suhim mesom", unit: "tanjir", quantity: 1, kcal: 420, protein: 24, carbs: 42, fat: 15.8 }],
  });
  return { ...actions, store, meal };
}

const run = (p: Promise<unknown>) => p.catch((e: Error) => e.message);

describe("updateMealAction and deleteMealAction", () => {
  beforeEach(async () => {
    vi.resetModules();
    vi.unstubAllEnvs();
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DOMACA_STORE", "memory");
    vi.stubEnv("AUTH_DEV_BYPASS", "1");
    redirect.mockClear();
    const { resetMemoryStore } = await import("@/store/memory");
    resetMemoryStore();
  });

  it("refuses both without a valid session and leaves the meal as it was", async () => {
    vi.stubEnv("AUTH_DEV_BYPASS", "");
    vi.stubEnv("AUTH_SECRET", "s".repeat(32));
    vi.stubEnv("APP_PASSWORD", "lozinka123");
    const { updateMealAction, deleteMealAction, store, meal } = await load();
    await expect(updateMealAction(edit(meal.id, { items: [{ ...grah, quantity: 2 }] }) as never)).rejects.toThrow(/prijavljeni/);
    await expect(deleteMealAction(meal.id)).rejects.toThrow(/prijavljeni/);
    expect(await store.getMeal(meal.id)).toEqual(meal);
  });

  it("a new portion scales the copied values, changes that day's total and returns to the day", async () => {
    const { updateMealAction, store, meal } = await load();
    expect(await run(updateMealAction(edit(meal.id, { items: [{ ...grah, quantity: 1.5 }] }) as never))).toBe(
      "NEXT_REDIRECT /dan/2026-12-02",
    );
    const [saved] = await store.listMealsForDay("2026-12-02");
    expect(saved.id).toBe(meal.id);
    expect(saved.items).toEqual([
      { dishId: "grah-sa-suhim-mesom", name: "Grah sa suhim mesom", unit: "tanjir", quantity: 1.5, kcal: 630, protein: 36, carbs: 63, fat: 23.7 },
    ]);
    const { dayTotal } = await import("@/domain/meal");
    expect(dayTotal(await store.listMealsForDay("2026-12-02")).kcal).toBe(630);
  });

  it("moves the meal to another day and returns to that day, today being the home screen", async () => {
    const { updateMealAction, store, meal } = await load();
    const { todayKey } = await import("@/domain/day");
    expect(await run(updateMealAction(edit(meal.id, { date: todayKey(), time: "08:00", type: "dorucak" }) as never))).toBe("NEXT_REDIRECT /");
    expect(await store.listMealsForDay("2026-12-02")).toEqual([]);
    expect(await store.listMealsForDay(todayKey())).toMatchObject([{ id: meal.id, type: "dorucak" }]);
  });

  it("rejects invalid changes and a meal that no longer exists without changing anything", async () => {
    const { updateMealAction, store, meal } = await load();
    for (const input of [
      edit(meal.id, { items: [] }),
      edit(meal.id, { items: [{ ...grah, quantity: 0 }] }),
      edit(meal.id, { date: "2026-02-30" }),
      edit("nepostojeci"),
    ]) {
      expect(await run(updateMealAction(input as never))).toEqual({ error: expect.any(String) });
    }
    expect(redirect).not.toHaveBeenCalled();
    expect(await store.getMeal(meal.id)).toEqual(meal);
    expect(await store.getMeal("nepostojeci")).toBeNull();
  });

  it("deletes the meal and returns to its day", async () => {
    const { deleteMealAction, store, meal } = await load();
    expect(await run(deleteMealAction(meal.id))).toBe("NEXT_REDIRECT /dan/2026-12-02");
    expect(await store.listMealsForDay("2026-12-02")).toEqual([]);
  });

  it("deleting a meal that is already gone goes to the home screen", async () => {
    const { deleteMealAction } = await load();
    expect(await run(deleteMealAction("nepostojeci"))).toBe("NEXT_REDIRECT /");
  });
});
