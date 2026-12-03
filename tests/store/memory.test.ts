import { beforeEach, describe, expect, it } from "vitest";
import { dayTotal } from "@/domain/meal";
import { createMemoryStore, resetMemoryStore } from "@/store/memory";
import type { DishInput, GoalVersion, MealInput } from "@/store/types";

const store = createMemoryStore();

beforeEach(() => resetMemoryStore());

const grah: DishInput = {
  name: "Grah",
  altNames: ["grah čorba"],
  unit: "tanjir",
  gramsPerUnit: 350,
  kcal: 400,
  protein: 20,
  carbs: 50,
  fat: 12,
  source: "USDA FoodData Central",
};

const lunch = (dishId: string, eatenAt = "2026-12-03T11:30:00.000Z"): MealInput => ({
  eatenAt,
  type: "rucak",
  items: [
    { dishId, name: "Grah", unit: "tanjir", quantity: 1.5, kcal: 600, protein: 30, carbs: 75, fat: 18 },
    { name: "Hljeb", unit: "kriška", quantity: 2, kcal: 160, protein: 6, carbs: 30, fat: 2 },
  ],
});

const goal = (validFrom: string, kcal: number): GoalVersion => ({
  validFrom,
  kcal,
  protein: 160,
  carbs: 180,
  fat: 60,
  manual: [],
});

describe("memory store", () => {
  it("saves and reads the profile", async () => {
    expect(await store.getProfile()).toBeNull();
    const profile = { weightKg: 92, heightCm: 182, age: 35, sex: "m" as const, activity: "moderate" as const, paceKgPerWeek: 0.5 };
    await store.saveProfile(profile);
    await store.saveProfile({ ...profile, weightKg: 90 });
    expect(await store.getProfile()).toEqual({ ...profile, weightKg: 90 });
  });

  it("gives an earlier day the goal that was valid on that day, not the current one", async () => {
    await store.addGoalVersion(goal("2026-11-01", 2200));
    await store.addGoalVersion({ ...goal("2026-12-01", 2000), manual: ["kcal"] });

    expect(await store.goalForDay("2026-10-31")).toBeNull();
    expect((await store.goalForDay("2026-11-15"))?.kcal).toBe(2200);
    expect((await store.goalForDay("2026-12-01"))?.kcal).toBe(2000);
    expect(await store.currentGoal()).toEqual({ ...goal("2026-12-01", 2000), manual: ["kcal"] });
  });

  it("lets a later change on the same day replace that day's goal", async () => {
    await store.addGoalVersion(goal("2026-12-01", 2000));
    await store.addGoalVersion(goal("2026-12-01", 1900));
    expect((await store.goalForDay("2026-12-01"))?.kcal).toBe(1900);
    expect((await store.currentGoal())?.kcal).toBe(1900);
  });

  it("adds, lists and reads dishes", async () => {
    const dish = await store.addDish(grah);
    expect(dish.id).toBeTruthy();
    expect(await store.getDish(dish.id)).toEqual(dish);
    expect(await store.listDishes()).toEqual([dish]);
    expect(await store.getDish("nema")).toBeNull();
  });

  it("does not change a saved meal's totals when the dish's values change later", async () => {
    const dish = await store.addDish(grah);
    const meal = await store.addMeal(lunch(dish.id));
    const before = dayTotal(await store.listMealsForDay("2026-12-03"));

    await store.updateDish({ ...dish, kcal: 999, protein: 1, carbs: 1, fat: 1 });

    expect((await store.getDish(dish.id))?.kcal).toBe(999);
    expect(await store.getMeal(meal.id)).toEqual(meal);
    expect(dayTotal(await store.listMealsForDay("2026-12-03"))).toEqual(before);
    expect(before.kcal).toBe(760);
  });

  it("files a meal under its Sarajevo day and lists a day's meals in time order", async () => {
    const late = await store.addMeal({ ...lunch("d"), eatenAt: "2026-12-03T23:30:00.000Z", type: "uzina" });
    const evening = await store.addMeal({ ...lunch("d"), eatenAt: "2026-12-04T18:00:00.000Z", type: "vecera" });
    expect(late.day).toBe("2026-12-04");

    expect((await store.listMealsForDay("2026-12-04")).map((m) => m.id)).toEqual([late.id, evening.id]);
    expect(await store.listMealsForDay("2026-12-03")).toEqual([]);
  });

  it("keeps the caller's meal id, and a repeated add with that id does not add a second meal", async () => {
    const first = await store.addMeal({ ...lunch("d"), id: "obrok-1" });
    expect(first.id).toBe("obrok-1");
    await store.addMeal({ ...lunch("d"), id: "obrok-1", type: "vecera" });
    expect(await store.listMealsForDay("2026-12-03")).toEqual([first]);
  });

  it("updates a meal, moving it to another day when its time changes", async () => {
    const meal = await store.addMeal(lunch("d"));
    const updated = await store.updateMeal(meal.id, { ...lunch("d"), eatenAt: "2026-12-02T18:00:00.000Z", type: "vecera", items: [] });
    expect(updated).toEqual({ id: meal.id, eatenAt: "2026-12-02T18:00:00.000Z", day: "2026-12-02", type: "vecera", items: [] });
    expect(await store.listMealsForDay("2026-12-03")).toEqual([]);
    expect(await store.listMealsForDay("2026-12-02")).toEqual([updated]);
    expect(await store.updateMeal("nema", lunch("d"))).toBeNull();
  });

  it("removes a deleted meal from the day's total", async () => {
    const kept = await store.addMeal(lunch("d"));
    const removed = await store.addMeal({ ...lunch("d"), eatenAt: "2026-12-03T18:00:00.000Z", type: "vecera" });
    expect(dayTotal(await store.listMealsForDay("2026-12-03")).kcal).toBe(1520);

    await store.deleteMeal(removed.id);

    expect(await store.getMeal(removed.id)).toBeNull();
    expect(await store.listMealsForDay("2026-12-03")).toEqual([kept]);
    expect(dayTotal(await store.listMealsForDay("2026-12-03")).kcal).toBe(760);
  });

  it("does not let a caller change stored data through a returned object", async () => {
    const meal = await store.addMeal(lunch("d"));
    meal.items[0].kcal = 1;
    expect((await store.getMeal(meal.id))?.items[0].kcal).toBe(600);
  });

  it("keeps its data across separately created store instances in the same process", async () => {
    await store.addDish(grah);
    expect(await createMemoryStore().listDishes()).toHaveLength(1);
  });
});
