/**
 * Meals and their totals. Every item carries its own copy of the values at
 * the time it was logged, so totals never read the dish list and later dish
 * edits leave past days unchanged.
 */

export const MACRO_KEYS = ["kcal", "protein", "carbs", "fat"] as const;
export type MacroKey = (typeof MACRO_KEYS)[number];

/** Energy in kcal, protein, carbs and fat in grams. */
export type Macros = Record<MacroKey, number>;

export const MEAL_TYPES = ["dorucak", "rucak", "vecera", "uzina"] as const;
export type MealType = (typeof MEAL_TYPES)[number];

/** `YYYY-MM-DD`, the calendar day in Sarajevo. */
export type DayKey = string;

export interface MealItem extends Macros {
  /** The dish it was picked from, kept only to offer it again; the values below are a copy. */
  dishId?: string | null;
  name: string;
  unit: string;
  quantity: number;
  // kcal, protein, carbs and fat are for the whole quantity, not per unit.
}

export interface Meal {
  id: string;
  /** ISO instant the meal was eaten. */
  eatenAt: string;
  /** Derived from `eatenAt` in Europe/Sarajevo. */
  day: DayKey;
  type: MealType;
  items: MealItem[];
}

const zero = (): Macros => ({ kcal: 0, protein: 0, carbs: 0, fat: 0 });

function add(a: Macros, b: Macros): Macros {
  return { kcal: a.kcal + b.kcal, protein: a.protein + b.protein, carbs: a.carbs + b.carbs, fat: a.fat + b.fat };
}

export function itemsTotal(items: MealItem[]): Macros {
  return items.reduce(add, zero());
}

export function dayTotal(meals: Meal[]): Macros {
  return meals.reduce((sum, meal) => add(sum, itemsTotal(meal.items)), zero());
}

/** What is left of the goal; negative once the goal is exceeded. */
export function remaining(goal: Macros, eaten: Macros): Macros {
  return {
    kcal: goal.kcal - eaten.kcal,
    protein: goal.protein - eaten.protein,
    carbs: goal.carbs - eaten.carbs,
    fat: goal.fat - eaten.fat,
  };
}
