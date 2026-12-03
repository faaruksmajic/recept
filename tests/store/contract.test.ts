/**
 * Behaviour every store must have, run against the memory store and against
 * the Postgres store over PGlite (a real Postgres in process) through the same
 * `SqlClient` surface the Neon driver provides in production.
 */
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { SEED_DISHES } from "@/data/dishes";
import { dayTotal } from "@/domain/meal";
import { createMemoryStore, resetMemoryStore } from "@/store/memory";
import type { SqlClient, SqlRow } from "@/store/postgres/neon";
import { createPostgresStore } from "@/store/postgres/store";
import type { DishInput, GoalVersion, MealInput, Store } from "@/store/types";

interface Backend {
  name: string;
  /** Empties the data and returns a fresh store. */
  reset(): Promise<Store>;
  /** A second store instance over the same data. */
  another(): Store;
}

function pgliteSql(db: PGlite): SqlClient {
  return {
    async query(text, params = []) {
      return (await db.query<SqlRow>(text, params)).rows;
    },
  };
}

const db = new PGlite();
const sql = pgliteSql(db);
afterAll(() => db.close());

const backends: Backend[] = [
  {
    name: "memory store",
    async reset() {
      resetMemoryStore();
      return createMemoryStore();
    },
    another: () => createMemoryStore(),
  },
  {
    name: "postgres store",
    async reset() {
      const store = createPostgresStore(sql);
      // Touch the store so the schema exists, then start from empty tables.
      await store.getProfile();
      await db.exec("TRUNCATE profile, goal_versions, dishes, meals RESTART IDENTITY");
      return store;
    },
    another: () => createPostgresStore(sql),
  },
];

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

const tufahija: DishInput = {
  name: "Tufahija",
  altNames: [],
  unit: "komad",
  gramsPerUnit: 200,
  kcal: 360,
  protein: 4,
  carbs: 60,
  fat: 12,
  source: "korisnik",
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

describe.each(backends)("$name", (backend) => {
  let store: Store;

  beforeEach(async () => {
    store = await backend.reset();
  });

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
    expect((await store.goalForDay("2027-01-01"))?.kcal).toBe(2000);
    expect(await store.currentGoal()).toEqual({ ...goal("2026-12-01", 2000), manual: ["kcal"] });
  });

  it("lets a later change on the same day replace that day's goal", async () => {
    expect(await store.currentGoal()).toBeNull();
    await store.addGoalVersion(goal("2026-12-01", 2000));
    await store.addGoalVersion(goal("2026-12-01", 1900));
    expect((await store.goalForDay("2026-12-01"))?.kcal).toBe(1900);
    expect((await store.currentGoal())?.kcal).toBe(1900);
  });

  it("adds, lists by name and reads dishes", async () => {
    const dish = await store.addDish(grah);
    const own = await store.addDish({ ...tufahija, id: "tufahija" });
    const cevapi = await store.addDish({ ...grah, name: "Ćevapi", id: "cevapi" });
    expect(dish.id).toBeTruthy();
    expect(own.id).toBe("tufahija");
    expect(await store.getDish(dish.id)).toEqual(dish);
    expect(await store.listDishes()).toEqual([cevapi, dish, own]);
    expect(await store.getDish("nema")).toBeNull();
  });

  it("updates a dish and returns null for a missing one", async () => {
    const dish = await store.addDish(grah);
    const changed = { ...dish, name: "Grah s mesom", kcal: 450 };
    expect(await store.updateDish(changed)).toEqual(changed);
    expect(await store.getDish(dish.id)).toEqual(changed);
    expect(await store.updateDish({ ...dish, id: "nema" })).toBeNull();
    expect(await store.listDishes()).toHaveLength(1);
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
    // Added out of order, so the listing has to sort by time.
    const evening = await store.addMeal({ ...lunch("d"), eatenAt: "2026-12-04T18:00:00.000Z", type: "vecera" });
    const late = await store.addMeal({ ...lunch("d"), eatenAt: "2026-12-03T23:30:00.000Z", type: "uzina" });
    const morning = await store.addMeal({ ...lunch("d"), eatenAt: "2026-12-04T07:00:00.000Z", type: "dorucak" });
    expect(late.day).toBe("2026-12-04");

    expect((await store.listMealsForDay("2026-12-04")).map((m) => m.id)).toEqual([late.id, morning.id, evening.id]);
    expect(await store.listMealsForDay("2026-12-03")).toEqual([]);
  });

  it("keeps the caller's meal id, and a repeated add with that id does not add a second meal", async () => {
    const first = await store.addMeal({ ...lunch("d"), id: "obrok-1" });
    expect(first.id).toBe("obrok-1");
    expect(await store.addMeal({ ...lunch("d"), id: "obrok-1", type: "vecera" })).toEqual(first);
    expect(await store.listMealsForDay("2026-12-03")).toEqual([first]);
  });

  it("stores one meal when the same id is added twice at once", async () => {
    const [a, b] = await Promise.all([store.addMeal({ ...lunch("d"), id: "obrok-2" }), backend.another().addMeal({ ...lunch("d"), id: "obrok-2" })]);
    expect(a).toEqual(b);
    expect(await store.listMealsForDay("2026-12-03")).toHaveLength(1);
  });

  it("updates a meal, moving it to another day when its time changes", async () => {
    const meal = await store.addMeal(lunch("d"));
    const updated = await store.updateMeal(meal.id, { ...lunch("d"), eatenAt: "2026-12-02T18:00:00.000Z", type: "vecera", items: [] });
    expect(updated).toEqual({ id: meal.id, eatenAt: "2026-12-02T18:00:00.000Z", day: "2026-12-02", type: "vecera", items: [] });
    expect(await store.getMeal(meal.id)).toEqual(updated);
    expect(await store.listMealsForDay("2026-12-03")).toEqual([]);
    expect(await store.listMealsForDay("2026-12-02")).toEqual([updated]);
  });

  it("returns null when updating a missing meal, and stores nothing", async () => {
    expect(await store.updateMeal("nema", lunch("d"))).toBeNull();
    expect(await store.getMeal("nema")).toBeNull();
    expect(await store.listMealsForDay("2026-12-03")).toEqual([]);
  });

  it("removes a deleted meal from the day's total", async () => {
    const kept = await store.addMeal(lunch("d"));
    const removed = await store.addMeal({ ...lunch("d"), eatenAt: "2026-12-03T18:00:00.000Z", type: "vecera" });
    expect(dayTotal(await store.listMealsForDay("2026-12-03")).kcal).toBe(1520);

    await store.deleteMeal(removed.id);
    await store.deleteMeal("nema");

    expect(await store.getMeal(removed.id)).toBeNull();
    expect(await store.listMealsForDay("2026-12-03")).toEqual([kept]);
    expect(dayTotal(await store.listMealsForDay("2026-12-03")).kcal).toBe(760);
  });

  describe("seeding the dish list", () => {
    it("fills an empty store with the seed dishes", async () => {
      await store.seedDishes(SEED_DISHES);
      expect(await store.listDishes()).toHaveLength(SEED_DISHES.length);
      expect(await store.getDish("cevapi")).toEqual(SEED_DISHES.find((d) => d.id === "cevapi"));
    });

    it("running it again neither duplicates dishes nor removes or reverts the user's dishes", async () => {
      await store.seedDishes(SEED_DISHES);
      const added = await store.addDish(tufahija);
      const cevapi = (await store.getDish("cevapi"))!;
      await store.updateDish({ ...cevapi, kcal: 600 });

      await store.seedDishes(SEED_DISHES);

      const dishes = await store.listDishes();
      expect(dishes).toHaveLength(SEED_DISHES.length + 1);
      expect(dishes).toContainEqual(added);
      expect((await store.getDish("cevapi"))?.kcal).toBe(600);
    });

    it("leaves a store that already has dishes as it is", async () => {
      await store.addDish(tufahija);
      await store.seedDishes(SEED_DISHES);
      expect(await store.listDishes()).toHaveLength(1);
    });

    it("two first calls at once do not duplicate", async () => {
      await Promise.all([store.seedDishes(SEED_DISHES), backend.another().seedDishes(SEED_DISHES)]);
      expect(await store.listDishes()).toHaveLength(SEED_DISHES.length);
    });
  });
});
