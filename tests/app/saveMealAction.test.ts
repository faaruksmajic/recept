import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
const redirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT ${url}`);
});
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }));

const tufahija = {
  dishId: null,
  name: "Tufahija",
  unit: "komad",
  quantity: 2,
  perUnit: { kcal: 300, protein: 4, carbs: 45, fat: 11 },
  saveToBase: true,
};

function meal(overrides: Record<string, unknown> = {}) {
  return { id: crypto.randomUUID(), date: "2026-12-02", time: "13:00", type: "rucak", items: [tufahija], ...overrides };
}

async function load() {
  const { saveMealAction } = await import("@/app/dodaj/actions");
  const { getStore } = await import("@/store");
  return { saveMealAction, store: getStore() };
}

async function save(input: unknown) {
  const { saveMealAction } = await import("@/app/dodaj/actions");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return saveMealAction(input as any).catch((e: Error) => e.message);
}

describe("saveMealAction", () => {
  beforeEach(async () => {
    vi.resetModules();
    vi.unstubAllEnvs();
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DOMACA_STORE", "memory");
    vi.stubEnv("AUTH_DEV_BYPASS", "1");
    redirect.mockClear();
    // "Today" is the day the test meals are on, unless a test says otherwise.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-02T15:00:00Z"));
    const { resetMemoryStore } = await import("@/store/memory");
    resetMemoryStore();
  });

  it("refuses without a valid session", async () => {
    vi.stubEnv("AUTH_DEV_BYPASS", "");
    vi.stubEnv("AUTH_SECRET", "s".repeat(32));
    vi.stubEnv("APP_PASSWORD", "lozinka123");
    const { saveMealAction, store } = await load();
    await expect(saveMealAction(meal() as never)).rejects.toThrow(/prijavljeni/);
    expect(await store.listMealsForDay("2026-12-02")).toEqual([]);
  });

  it("stores copies of the values for the whole portion and goes to the home screen", async () => {
    const { store } = await load();
    expect(await save(meal({ items: [{ ...tufahija, saveToBase: false }] }))).toBe("NEXT_REDIRECT /");
    const [saved] = await store.listMealsForDay("2026-12-02");
    expect(saved.items).toEqual([
      { dishId: null, name: "Tufahija", unit: "komad", quantity: 2, kcal: 600, protein: 8, carbs: 90, fat: 22 },
    ]);
  });

  it("saves tufahija to the base so a later search finds it with the same values", async () => {
    const { store } = await load();
    expect(await save(meal())).toBe("NEXT_REDIRECT /");
    const { searchDishes } = await import("@/domain/dishSearch");
    const [found] = searchDishes(await store.listDishes(), "tufahija");
    expect(found).toMatchObject({ name: "Tufahija", unit: "komad", kcal: 300, protein: 4, carbs: 45, fat: 11 });
    const [saved] = await store.listMealsForDay("2026-12-02");
    expect(saved.items[0].dishId).toBe(found.id);
  });

  it("uses the existing dish when the new name matches one without diacritics, without a duplicate", async () => {
    const { store } = await load();
    const before = (await store.listDishes()).length;
    const cevapi = { ...tufahija, name: "cevapi", unit: "porcija", quantity: 1 };
    expect(await save(meal({ items: [cevapi] }))).toBe("NEXT_REDIRECT /");
    expect((await store.listDishes()).length).toBe(before);
    const [saved] = await store.listMealsForDay("2026-12-02");
    expect(saved.items[0].dishId).toBe("cevapi");
  });

  it("puts a lunch moved from 18:00 to 13:00 on that day at 13:00 Sarajevo time", async () => {
    vi.setSystemTime(new Date("2026-12-03T17:00:00Z"));
    const { store } = await load();
    await save(meal({ date: "2026-12-03", time: "13:00", type: "rucak" }));
    const [saved] = await store.listMealsForDay("2026-12-03");
    expect(saved).toMatchObject({ eatenAt: "2026-12-03T12:00:00.000Z", day: "2026-12-03", type: "rucak" });
  });

  it("puts a meal entered with yesterday's date on yesterday", async () => {
    const { store } = await load();
    const { todayKey, dayBounds } = await import("@/domain/day");
    const yesterday = todayKey(new Date(dayBounds(todayKey()).start.getTime() - 1));
    await save(meal({ date: yesterday, time: "08:30", type: "dorucak" }));
    expect(await store.listMealsForDay(yesterday)).toHaveLength(1);
    expect(await store.listMealsForDay(todayKey())).toHaveLength(0);
  });

  it("stores one meal and one new dish when the same meal is submitted twice", async () => {
    const { store } = await load();
    const input = meal();
    await save(input);
    await save(input);
    expect(await store.listMealsForDay("2026-12-02")).toHaveLength(1);
    const { searchDishes } = await import("@/domain/dishSearch");
    expect(searchDishes(await store.listDishes(), "tufahija")).toHaveLength(1);
  });

  it("rejects a meal without items or with a portion that is not a positive number, storing nothing", async () => {
    const { store } = await load();
    for (const items of [[], [{ ...tufahija, quantity: 0 }], [{ ...tufahija, quantity: Number.NaN }], [{ ...tufahija, perUnit: { ...tufahija.perUnit, kcal: Infinity } }]]) {
      const result = await save(meal({ items }));
      expect(result).toEqual({ error: expect.any(String) });
    }
    expect(await save(meal({ date: "2026-02-30" }))).toEqual({ error: expect.any(String) });
    expect(redirect).not.toHaveBeenCalled();
    expect(await store.listMealsForDay("2026-12-02")).toEqual([]);
  });

  it("returns to the earlier day the meal was added for, so the saved meal is on screen", async () => {
    const { store } = await load();
    expect(await save(meal({ date: "2026-12-01", items: [{ ...tufahija, saveToBase: false }] }))).toBe(
      "NEXT_REDIRECT /dan/2026-12-01",
    );
    expect(await store.listMealsForDay("2026-12-01")).toHaveLength(1);
  });

  it("rejects a meal dated after today, storing nothing", async () => {
    const { store } = await load();
    const result = await save(meal({ date: "2026-12-03" }));
    expect(result).toEqual({ error: expect.any(String) });
    expect(await store.listMealsForDay("2026-12-03")).toEqual([]);
    expect(redirect).not.toHaveBeenCalled();
  });
});
