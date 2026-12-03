/**
 * Persistence boundary. One implementation keeps everything in Postgres
 * (Neon), the other in process memory for tests and local development.
 * Nothing else talks to the database directly.
 */
import type { DayKey, MacroKey, Macros, Meal, MealItem, MealType } from "@/domain/meal";

export type Sex = "m" | "f";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "active" | "veryActive";

export interface Profile {
  weightKg: number;
  heightCm: number;
  age: number;
  sex: Sex;
  activity: ActivityLevel;
  /** Desired weight loss in kg per week. */
  paceKgPerWeek: number;
}

/**
 * One version of the daily goal. Every change (manual edit or recalculation)
 * adds a version valid from the day it was made, so earlier days keep the
 * goal they had.
 */
export interface GoalVersion extends Macros {
  validFrom: DayKey;
  /** Values the user set by hand; a recalculation clears them. */
  manual: MacroKey[];
}

/** A dish; kcal, protein, carbs and fat are per one `unit`. */
export interface Dish extends Macros {
  id: string;
  name: string;
  altNames: string[];
  /** Portion unit, e.g. tanjir, komad, kriška, kašika, šolja, 100 g. */
  unit: string;
  gramsPerUnit: number;
  /** Where the values come from, e.g. a nutrition table or "korisnik". */
  source: string;
}

export type DishInput = Omit<Dish, "id"> & { id?: string };

/** A meal as the caller provides it; the store derives the Sarajevo day from `eatenAt`. */
export interface MealInput {
  /** Optional caller-chosen id, so a repeated submit of the same meal is not stored twice. */
  id?: string;
  eatenAt: string;
  type: MealType;
  items: MealItem[];
}

export interface Store {
  getProfile(): Promise<Profile | null>;
  saveProfile(profile: Profile): Promise<void>;

  addGoalVersion(goal: GoalVersion): Promise<void>;
  /** The latest version with `validFrom` on or before the day; among same-day versions the last added. */
  goalForDay(day: DayKey): Promise<GoalVersion | null>;
  /** The most recent version. */
  currentGoal(): Promise<GoalVersion | null>;

  /** All dishes, by name. */
  listDishes(): Promise<Dish[]>;
  getDish(id: string): Promise<Dish | null>;
  addDish(input: DishInput): Promise<Dish>;
  /** Replaces a dish's fields; null when there is no such dish. Saved meals keep their own copies. */
  updateDish(dish: Dish): Promise<Dish | null>;
  /** Adds these dishes only when there are no dishes at all, so the user's dishes and edits stay. */
  seedDishes(dishes: readonly Dish[]): Promise<void>;

  /** Adds a meal; when a meal with the given id already exists it is returned unchanged. */
  addMeal(input: MealInput): Promise<Meal>;
  /** Replaces a meal's time, type and items; null when there is no such meal. */
  updateMeal(id: string, input: MealInput): Promise<Meal | null>;
  deleteMeal(id: string): Promise<void>;
  getMeal(id: string): Promise<Meal | null>;
  /** The day's meals, earliest first. */
  listMealsForDay(day: DayKey): Promise<Meal[]>;
}
