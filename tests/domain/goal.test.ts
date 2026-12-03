import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computeGoal, readGoalValues, readProfile, recalculatedGoal, withManualValues } from "@/domain/goal";
import type { Profile } from "@/store/types";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, set: () => undefined }) }));
const redirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT ${url}`);
});
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));

const round10 = (n: number) => Math.round(n / 10) * 10;

const marko: Profile = { weightKg: 95, heightCm: 180, age: 32, sex: "m", activity: "moderate", paceKgPerWeek: 0.5 };

describe("computeGoal", () => {
  it("uses Mifflin-St Jeor times activity minus the pace deficit, 2 g protein per kg, 25% fat and carbs as the rest", () => {
    const goal = computeGoal(marko);
    const kcal = round10((10 * 95 + 6.25 * 180 - 5 * 32 + 5) * 1.55 - 550);
    const fat = Math.round((0.25 * kcal) / 9);
    expect(goal).toEqual({
      kcal,
      protein: 190,
      fat,
      carbs: Math.round((kcal - 190 * 4 - fat * 9) / 4),
    });
    expect(goal).toEqual({ kcal: 2430, protein: 190, fat: 68, carbs: 265 });
  });

  it("uses the women's formula", () => {
    const goal = computeGoal({ weightKg: 70, heightCm: 168, age: 30, sex: "f", activity: "light", paceKgPerWeek: 0.25 });
    expect(goal.kcal).toBe(round10((10 * 70 + 6.25 * 168 - 5 * 30 - 161) * 1.375 - 275));
  });

  it("returns the floor when the pace would push kcal under it", () => {
    const old = { heightCm: 160, age: 65, activity: "sedentary", paceKgPerWeek: 1 } as const;
    expect(computeGoal({ ...old, weightKg: 60, sex: "m" }).kcal).toBe(1500);
    expect(computeGoal({ ...old, weightKg: 50, sex: "f" }).kcal).toBe(1200);
  });

  it("never gives negative carbs", () => {
    const goal = computeGoal({ weightKg: 150, heightCm: 150, age: 70, sex: "f", activity: "sedentary", paceKgPerWeek: 1 });
    expect(goal.protein).toBe(300);
    expect(goal.carbs).toBe(0);
  });
});

describe("manual values", () => {
  it("overriding only kcal leaves the computed protein, carbs and fat unchanged", () => {
    const computed = recalculatedGoal(marko, "2026-12-03");
    const edited = withManualValues(computed, { ...computed, kcal: 2000 }, "2026-12-04");
    expect(edited).toEqual({ kcal: 2000, protein: 190, carbs: 265, fat: 68, manual: ["kcal"], validFrom: "2026-12-04" });
  });

  it("keeps earlier manual values and marks newly changed ones", () => {
    const first = withManualValues(recalculatedGoal(marko, "2026-12-01"), { kcal: 2000, protein: 190, carbs: 265, fat: 68 }, "2026-12-01")!;
    const second = withManualValues(first, { ...first, protein: 170 }, "2026-12-03");
    expect(second).toMatchObject({ kcal: 2000, protein: 170, manual: ["kcal", "protein"] });
  });

  it("gives no new version when nothing changed", () => {
    const computed = recalculatedGoal(marko, "2026-12-03");
    expect(withManualValues(computed, { ...computed }, "2026-12-03")).toBeNull();
  });

  it("a recalculation has no manual values", () => {
    expect(recalculatedGoal(marko, "2026-12-03").manual).toEqual([]);
  });
});

describe("readProfile", () => {
  const fields = { weightKg: "95,5", heightCm: "180", age: "32", sex: "m", activity: "moderate", paceKgPerWeek: "0.5" };

  it("reads the form, accepting a decimal comma", () => {
    expect(readProfile(fields)).toEqual({ profile: { ...marko, weightKg: 95.5 } });
  });

  it.each([
    ["weightKg", "0"],
    ["weightKg", "-80"],
    ["heightCm", "0"],
    ["heightCm", "-1"],
  ])("rejects %s = %s with a message", (name, value) => {
    const result = readProfile({ ...fields, [name]: value });
    expect("error" in result && result.error).toMatch(/težin|visin/i);
  });
});

describe("readGoalValues", () => {
  it("reads four whole numbers", () => {
    expect(readGoalValues({ kcal: "2000", protein: "180,4", carbs: "200", fat: "60" })).toEqual({
      values: { kcal: 2000, protein: 180, carbs: 200, fat: 60 },
    });
  });
});

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [k, v] of Object.entries(values)) data.set(k, v);
  return data;
}

const profileFields = { weightKg: "95", heightCm: "180", age: "32", sex: "m", activity: "moderate", paceKgPerWeek: "0.5" };

describe("first run and profile actions", () => {
  beforeEach(async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("AUTH_DEV_BYPASS", "1");
    vi.stubEnv("DOMACA_STORE", "memory");
    redirect.mockClear();
    (await import("@/store/memory")).resetMemoryStore();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("first run saves the profile and the computed goal, with an edited value marked manual, and goes home", async () => {
    const { finishSetupAction } = await import("@/app/pocetak/actions");
    const { getStore } = await import("@/store");
    const { todayKey } = await import("@/domain/day");

    await expect(
      finishSetupAction({}, form({ ...profileFields, kcal: "2000", protein: "190", carbs: "265", fat: "68" })),
    ).rejects.toThrow("NEXT_REDIRECT /");

    const store = getStore();
    expect(await store.getProfile()).toEqual(marko);
    expect(await store.currentGoal()).toEqual({ kcal: 2000, protein: 190, carbs: 265, fat: 68, manual: ["kcal"], validFrom: todayKey() });
  });

  it("first run rejects a zero weight and saves nothing", async () => {
    const { finishSetupAction } = await import("@/app/pocetak/actions");
    const { getStore } = await import("@/store");
    const state = await finishSetupAction({}, form({ ...profileFields, weightKg: "0", kcal: "2000", protein: "1", carbs: "1", fat: "1" }));
    expect(state.error).toMatch(/težin/i);
    expect(await getStore().getProfile()).toBeNull();
  });

  it("with a manual goal of 2000 kcal, saving a new weight keeps 2000 and recalculating computes it anew", async () => {
    const { finishSetupAction } = await import("@/app/pocetak/actions");
    const { saveProfileAction } = await import("@/app/profil/actions");
    const { getStore } = await import("@/store");
    const store = getStore();

    await finishSetupAction({}, form({ ...profileFields, kcal: "2000", protein: "190", carbs: "265", fat: "68" })).catch(() => undefined);

    const lighter = { ...profileFields, weightKg: "90" };
    await saveProfileAction({}, form({ ...lighter, intent: "save" }));
    expect((await store.getProfile())?.weightKg).toBe(90);
    expect((await store.currentGoal())?.kcal).toBe(2000);

    await saveProfileAction({}, form({ ...lighter, intent: "recalculate" }));
    const expected = computeGoal({ ...marko, weightKg: 90 });
    expect(await store.currentGoal()).toMatchObject({ ...expected, manual: [] });
    expect(expected.kcal).not.toBe(2000);
  });

  it("saving an edited goal value adds a version with only that value marked manual", async () => {
    const { finishSetupAction } = await import("@/app/pocetak/actions");
    const { saveGoalAction } = await import("@/app/profil/actions");
    const { getStore } = await import("@/store");

    await finishSetupAction({}, form({ ...profileFields, kcal: "2430", protein: "190", carbs: "265", fat: "68" })).catch(() => undefined);
    await saveGoalAction({}, form({ kcal: "2430", protein: "170", carbs: "265", fat: "68" }));
    expect(await getStore().currentGoal()).toMatchObject({ kcal: 2430, protein: 170, manual: ["protein"] });
  });
});
