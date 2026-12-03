/**
 * Store backed by Postgres. Each record lives whole in a `data` JSON column;
 * the columns beside it exist for lookups and ordering. The schema is created
 * on first use, once per store instance. `schema.sql` holds a readable copy.
 */
import { dayKeyOf } from "@/domain/day";
import type { Meal } from "@/domain/meal";
import type { Dish, GoalVersion, MealInput, Profile, Store } from "../types";
import type { SqlClient, SqlRow } from "./neon";

export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS profile (
    id smallint PRIMARY KEY CHECK (id = 1),
    data jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS goal_versions (
    seq bigserial PRIMARY KEY,
    valid_from date NOT NULL,
    data jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS goal_versions_valid_from ON goal_versions (valid_from)`,
  `CREATE TABLE IF NOT EXISTS dishes (
    id text PRIMARY KEY,
    name text NOT NULL,
    data jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS meals (
    id text PRIMARY KEY,
    eaten_at timestamptz NOT NULL,
    day date NOT NULL,
    data jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS meals_day ON meals (day, eaten_at)`,
];

/** jsonb arrives parsed from the Neon driver; a string is parsed defensively. */
function parseJson<T>(value: unknown): T {
  return (typeof value === "string" ? JSON.parse(value) : value) as T;
}

const first = <T>(rows: SqlRow[]): T | null => (rows.length > 0 ? parseJson<T>(rows[0].data) : null);

function toMeal(id: string, input: MealInput): Meal {
  return { id, eatenAt: input.eatenAt, day: dayKeyOf(input.eatenAt), type: input.type, items: input.items };
}

export function createPostgresStore(sql: SqlClient): Store {
  let schemaReady: Promise<void> | undefined;

  function ready(): Promise<void> {
    schemaReady ??= (async () => {
      for (const statement of SCHEMA) await sql.query(statement);
    })().catch((e: unknown) => {
      schemaReady = undefined;
      throw e;
    });
    return schemaReady;
  }

  async function query(text: string, params: unknown[] = []): Promise<SqlRow[]> {
    await ready();
    return sql.query(text, params);
  }

  return {
    async getProfile() {
      return first<Profile>(await query(`SELECT data FROM profile WHERE id = 1`));
    },

    async saveProfile(profile) {
      await query(
        `INSERT INTO profile (id, data) VALUES (1, $1::jsonb)
         ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`,
        [JSON.stringify(profile)],
      );
    },

    async addGoalVersion(goal) {
      await query(`INSERT INTO goal_versions (valid_from, data) VALUES ($1::date, $2::jsonb)`, [goal.validFrom, JSON.stringify(goal)]);
    },

    async goalForDay(day) {
      return first<GoalVersion>(
        await query(`SELECT data FROM goal_versions WHERE valid_from <= $1::date ORDER BY valid_from DESC, seq DESC LIMIT 1`, [day]),
      );
    },

    async currentGoal() {
      return first<GoalVersion>(await query(`SELECT data FROM goal_versions ORDER BY valid_from DESC, seq DESC LIMIT 1`));
    },

    async listDishes() {
      const rows = await query(`SELECT data FROM dishes`);
      return rows.map((r) => parseJson<Dish>(r.data)).sort((a, b) => a.name.localeCompare(b.name, "bs"));
    },

    async getDish(id) {
      return first<Dish>(await query(`SELECT data FROM dishes WHERE id = $1`, [id]));
    },

    async addDish(input) {
      const dish: Dish = { ...input, id: input.id ?? crypto.randomUUID() };
      await query(`INSERT INTO dishes (id, name, data) VALUES ($1, $2, $3::jsonb)`, [dish.id, dish.name, JSON.stringify(dish)]);
      return dish;
    },

    async updateDish(dish) {
      return first<Dish>(
        await query(`UPDATE dishes SET name = $2, data = $3::jsonb WHERE id = $1 RETURNING data`, [dish.id, dish.name, JSON.stringify(dish)]),
      );
    },

    async seedDishes(dishes) {
      // One statement, so a failure leaves no partial list and two first requests at once cannot both insert.
      await query(
        `INSERT INTO dishes (id, name, data)
         SELECT d->>'id', d->>'name', d FROM jsonb_array_elements($1::jsonb) AS d
         WHERE NOT EXISTS (SELECT 1 FROM dishes)
         ON CONFLICT (id) DO NOTHING`,
        [JSON.stringify(dishes)],
      );
    },

    async addMeal(input) {
      const meal = toMeal(input.id ?? crypto.randomUUID(), input);
      const inserted = first<Meal>(
        await query(
          `INSERT INTO meals (id, eaten_at, day, data) VALUES ($1, $2::timestamptz, $3::date, $4::jsonb)
           ON CONFLICT (id) DO NOTHING RETURNING data`,
          [meal.id, meal.eatenAt, meal.day, JSON.stringify(meal)],
        ),
      );
      if (inserted) return inserted;
      const existing = first<Meal>(await query(`SELECT data FROM meals WHERE id = $1`, [meal.id]));
      if (!existing) throw new Error(`Meal ${meal.id} was neither inserted nor found`);
      return existing;
    },

    async updateMeal(id, input) {
      const meal = toMeal(id, input);
      return first<Meal>(
        await query(`UPDATE meals SET eaten_at = $2::timestamptz, day = $3::date, data = $4::jsonb WHERE id = $1 RETURNING data`, [
          id,
          meal.eatenAt,
          meal.day,
          JSON.stringify(meal),
        ]),
      );
    },

    async deleteMeal(id) {
      await query(`DELETE FROM meals WHERE id = $1`, [id]);
    },

    async getMeal(id) {
      return first<Meal>(await query(`SELECT data FROM meals WHERE id = $1`, [id]));
    },

    async listMealsForDay(day) {
      const rows = await query(`SELECT data FROM meals WHERE day = $1::date ORDER BY eaten_at, created_at`, [day]);
      return rows.map((r) => parseJson<Meal>(r.data));
    },
  };
}
