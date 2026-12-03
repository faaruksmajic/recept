/**
 * Loads the starting dish list on first use of the dishes. The store adds it
 * only while there are no dishes, so the user's saved dishes and edits stay.
 */
import { SEED_DISHES } from "@/data/dishes";
import type { Dish, Store } from "./types";

/** The store with the seed loaded before its first dish read or write. */
export function withSeededDishes(store: Store, seed: readonly Dish[] = SEED_DISHES): Store {
  let seeded: Promise<void> | undefined;

  function ensureSeeded(): Promise<void> {
    seeded ??= store.seedDishes(seed).catch((e: unknown) => {
      seeded = undefined;
      throw e;
    });
    return seeded;
  }

  return {
    ...store,
    async listDishes() {
      await ensureSeeded();
      return store.listDishes();
    },
    async getDish(id) {
      await ensureSeeded();
      return store.getDish(id);
    },
    async addDish(input) {
      await ensureSeeded();
      return store.addDish(input);
    },
    async updateDish(dish) {
      await ensureSeeded();
      return store.updateDish(dish);
    },
  };
}
