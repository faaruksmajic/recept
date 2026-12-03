/**
 * In-memory store for tests and local development. State lives on the
 * process global so the Next.js dev server keeps it across requests;
 * `resetMemoryStore` clears it between tests.
 */
import { dayKeyOf } from "@/domain/day";
import type { Meal } from "@/domain/meal";
import type { Dish, GoalVersion, MealInput, Profile, Store } from "./types";

interface MemoryState {
  profile?: Profile;
  /** In the order they were added. */
  goals: GoalVersion[];
  dishes: Map<string, Dish>;
  meals: Map<string, Meal>;
}

// The Next.js dev server compiles server actions and pages as separate module
// graphs, so module scope alone would give each its own copy; globalThis is
// the one scope they share within the process.
const STATE_KEY = Symbol.for("domaca-forma.memoryStore");
const globalState = globalThis as typeof globalThis & { [STATE_KEY]?: MemoryState };
const state: MemoryState = (globalState[STATE_KEY] ??= { goals: [], dishes: new Map(), meals: new Map() });

const clone = <T>(value: T): T => structuredClone(value);

export function resetMemoryStore(): void {
  state.profile = undefined;
  state.goals.length = 0;
  state.dishes.clear();
  state.meals.clear();
}

function toMeal(id: string, input: MealInput): Meal {
  return { id, eatenAt: input.eatenAt, day: dayKeyOf(input.eatenAt), type: input.type, items: clone(input.items) };
}

/** Last added among those with the greatest `validFrom`. */
function latest(goals: GoalVersion[]): GoalVersion | null {
  let best: GoalVersion | null = null;
  for (const g of goals) if (!best || g.validFrom >= best.validFrom) best = g;
  return best ? clone(best) : null;
}

export function createMemoryStore(): Store {
  return {
    async getProfile() {
      return state.profile ? clone(state.profile) : null;
    },

    async saveProfile(profile) {
      state.profile = clone(profile);
    },

    async addGoalVersion(goal) {
      state.goals.push(clone(goal));
    },

    async goalForDay(day) {
      return latest(state.goals.filter((g) => g.validFrom <= day));
    },

    async currentGoal() {
      return latest(state.goals);
    },

    async listDishes() {
      return [...state.dishes.values()].sort((a, b) => a.name.localeCompare(b.name, "bs")).map(clone);
    },

    async getDish(id) {
      const dish = state.dishes.get(id);
      return dish ? clone(dish) : null;
    },

    async addDish(input) {
      const dish: Dish = { ...clone(input), id: input.id ?? crypto.randomUUID() };
      state.dishes.set(dish.id, dish);
      return clone(dish);
    },

    async updateDish(dish) {
      if (!state.dishes.has(dish.id)) return null;
      state.dishes.set(dish.id, clone(dish));
      return clone(dish);
    },

    async seedDishes(dishes) {
      if (state.dishes.size > 0) return;
      for (const dish of dishes) state.dishes.set(dish.id, clone(dish));
    },

    async addMeal(input) {
      const existing = input.id ? state.meals.get(input.id) : undefined;
      if (existing) return clone(existing);
      const meal = toMeal(input.id ?? crypto.randomUUID(), input);
      state.meals.set(meal.id, meal);
      return clone(meal);
    },

    async updateMeal(id, input) {
      if (!state.meals.has(id)) return null;
      const meal = toMeal(id, input);
      state.meals.set(id, meal);
      return clone(meal);
    },

    async deleteMeal(id) {
      state.meals.delete(id);
    },

    async getMeal(id) {
      const meal = state.meals.get(id);
      return meal ? clone(meal) : null;
    },

    async listMealsForDay(day) {
      return [...state.meals.values()]
        .filter((m) => m.day === day)
        .sort((a, b) => Date.parse(a.eatenAt) - Date.parse(b.eatenAt))
        .map(clone);
    },
  };
}
