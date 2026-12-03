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

describe("seeding the dish list", () => {
  it("fills an empty store with the seed dishes", async () => {
    const store = createMemoryStore();
    await store.seedDishes(SEED_DISHES);
    expect(await store.listDishes()).toHaveLength(SEED_DISHES.length);
    expect(await store.getDish("cevapi")).toEqual(SEED_DISHES.find((d) => d.id === "cevapi"));
  });

  it("running it again neither duplicates dishes nor removes or reverts the user's dishes", async () => {
    const store = createMemoryStore();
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
    const store = createMemoryStore();
    await store.addDish(tufahija);
    await store.seedDishes(SEED_DISHES);
    expect(await store.listDishes()).toHaveLength(1);
  });
});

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
