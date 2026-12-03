/**
 * Picks the store: in-memory for local development and tests, otherwise
 * Postgres. The Postgres store is created once per process so the schema
 * check and the dish seeding run once, not per request. Both load the
 * starting dish list on first use while the list is empty.
 */
import { env } from "@/env";
import { createMemoryStore } from "./memory";
import { createNeonSql } from "./postgres/neon";
import { createPostgresStore } from "./postgres/store";
import { withSeededDishes } from "./seed";
import type { Store } from "./types";

export type { ActivityLevel, Dish, DishInput, GoalVersion, MealInput, Profile, Sex, Store } from "./types";

let postgresStore: Store | undefined;

export function getStore(): Store {
  const config = env();
  if (config.store === "memory") return withSeededDishes(createMemoryStore());
  if (!config.DATABASE_URL) throw new Error("DATABASE_URL is required for the Postgres store");
  postgresStore ??= withSeededDishes(createPostgresStore(createNeonSql(config.DATABASE_URL)));
  return postgresStore;
}
