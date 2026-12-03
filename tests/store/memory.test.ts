/** Memory-store specifics; the shared store behaviour is in contract.test.ts. */
import { beforeEach, describe, expect, it } from "vitest";
import { createMemoryStore, resetMemoryStore } from "@/store/memory";
import type { DishInput, MealInput } from "@/store/types";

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

const lunch: MealInput = {
  eatenAt: "2026-12-03T11:30:00.000Z",
  type: "rucak",
  items: [{ name: "Grah", unit: "tanjir", quantity: 1.5, kcal: 600, protein: 30, carbs: 75, fat: 18 }],
};

describe("memory store", () => {
  it("does not let a caller change stored data through a returned object", async () => {
    const meal = await store.addMeal(lunch);
    meal.items[0].kcal = 1;
    expect((await store.getMeal(meal.id))?.items[0].kcal).toBe(600);
  });

  it("keeps its data across separately created store instances in the same process", async () => {
    await store.addDish(grah);
    expect(await createMemoryStore().listDishes()).toHaveLength(1);
  });
});
