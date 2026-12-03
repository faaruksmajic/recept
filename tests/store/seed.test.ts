import { beforeEach, describe, expect, it } from "vitest";
import { SEED_DISHES } from "@/data/dishes";
import { createMemoryStore, resetMemoryStore } from "@/store/memory";
import { withSeededDishes } from "@/store/seed";
import type { DishInput } from "@/store/types";

beforeEach(() => resetMemoryStore());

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

describe("withSeededDishes", () => {
  it("seeds on first use of the dish list", async () => {
    const store = withSeededDishes(createMemoryStore());
    expect(await store.listDishes()).toHaveLength(SEED_DISHES.length);
  });

  it("seeds before a dish is added first, so the added dish joins the seed", async () => {
    const store = withSeededDishes(createMemoryStore());
    await store.addDish(tufahija);
    expect(await store.listDishes()).toHaveLength(SEED_DISHES.length + 1);
  });

  it("a second wrapped store over the same data does not duplicate", async () => {
    await withSeededDishes(createMemoryStore()).listDishes();
    expect(await withSeededDishes(createMemoryStore()).listDishes()).toHaveLength(SEED_DISHES.length);
  });
});
