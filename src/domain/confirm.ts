/**
 * The confirm screen before a meal is saved: portions, the live total, and
 * the meal's date, time and type. Runs in the browser; the server repeats
 * the value calculation when it saves.
 */
import { localHourOf, localTimeOf, suggestMealTypeForHour, todayKey } from "./day";
import { MACRO_KEYS, type DayKey, type Macros, type Meal, type MealType } from "./meal";
import type { SuggestedItem } from "./suggestion";
import type { Dish } from "@/store/types";

export const PORTION_STEPS = [0.5, 1, 1.5, 2] as const;

export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  dorucak: "Doručak",
  rucak: "Ručak",
  vecera: "Večera",
  uzina: "Užina",
};

/** One line on the confirm screen. `quantity` is null while the typed portion is not a positive number. */
export interface DraftItem extends Omit<SuggestedItem, "quantity"> {
  /** Stable key for the list on screen. */
  key: string;
  quantity: number | null;
  /** For a dish not in the base: save it there with these values. */
  saveToBase: boolean;
}

export function draftFromSuggestion(item: SuggestedItem, key: string): DraftItem {
  return { ...item, perUnit: { ...item.perUnit }, key, saveToBase: false };
}

/** A base dish as a line; the portion stays when an existing line's dish is swapped. */
export function draftFromDish(dish: Dish, key: string, quantity: number | null = 1): DraftItem {
  return {
    key,
    dishId: dish.id,
    name: dish.name,
    unit: dish.unit,
    quantity,
    perUnit: { kcal: dish.kcal, protein: dish.protein, carbs: dish.carbs, fat: dish.fat },
    inBase: true,
    saveToBase: false,
  };
}

export function withQuantity(item: DraftItem, quantity: number | null): DraftItem {
  return { ...item, quantity };
}

/** A typed portion: a positive number, with a decimal comma or dot; otherwise null. */
export function parseQuantity(text: string): number | null {
  const value = Number(text.trim().replace(",", "."));
  return text.trim() !== "" && Number.isFinite(value) && value > 0 ? value : null;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Values for the whole portion: per-unit values × quantity, to one decimal. */
export function portionValues(perUnit: Macros, quantity: number): Macros {
  const out = {} as Macros;
  for (const key of MACRO_KEYS) out[key] = round1(perUnit[key] * quantity);
  return out;
}

export function itemValues(item: DraftItem): Macros {
  return portionValues(item.perUnit, item.quantity ?? 0);
}

/** Sum of the lines with a valid portion. */
export function draftTotal(items: readonly DraftItem[]): Macros {
  const total: Macros = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const item of items) {
    const values = itemValues(item);
    for (const key of MACRO_KEYS) total[key] = round1(total[key] + values[key]);
  }
  return total;
}

// Formatted by hand: not every phone browser ships a Bosnian number locale.
const decimalComma = (n: number) => String(n).replace(".", ",");

export const formatKcal = (n: number) => decimalComma(Math.round(n));
/** Grams and portions: at most one decimal, with a decimal comma. */
export const formatGrams = (n: number) => decimalComma(round1(n));
export const formatQuantity = formatGrams;

/** When the meal was eaten, as a Sarajevo date and wall-clock time, and its type. */
export interface MealTime {
  date: DayKey;
  /** `HH:MM` */
  time: string;
  type: MealType;
  /** Once the user picks a type, a time change no longer suggests one. */
  typeChosen: boolean;
}

/** Now in Sarajevo, on the given day when the entry was opened from that day. */
export function initialMealTime(now: Date, day?: DayKey | null): MealTime {
  return { date: day ?? todayKey(now), time: localTimeOf(now), type: suggestMealTypeForHour(localHourOf(now)), typeChosen: false };
}

export function changeMealTime(when: MealTime, time: string): MealTime {
  const hour = Number(time.slice(0, 2));
  if (when.typeChosen || !Number.isInteger(hour)) return { ...when, time };
  return { ...when, time, type: suggestMealTypeForHour(hour) };
}

export function changeMealType(when: MealTime, type: MealType): MealTime {
  return { ...when, type, typeChosen: true };
}

/**
 * A saved meal back on the confirm screen. Its items hold copies for the whole
 * portion, so the per-unit values are those copies divided by the quantity and
 * a new portion scales them; the dish list is not read again.
 */
export function draftsFromMeal(meal: Meal): DraftItem[] {
  return meal.items.map((item, index) => {
    const perUnit = {} as Macros;
    for (const key of MACRO_KEYS) perUnit[key] = item[key] / item.quantity;
    return {
      key: `${meal.id}-${index}`,
      dishId: item.dishId ?? null,
      name: item.name,
      unit: item.unit,
      quantity: item.quantity,
      perUnit,
      inBase: Boolean(item.dishId),
      saveToBase: false,
    };
  });
}

/** A saved meal's Sarajevo day and time; its type counts as chosen, so a time change keeps it. */
export function mealTimeOfMeal(meal: Meal): MealTime {
  return { date: meal.day, time: localTimeOf(meal.eatenAt), type: meal.type, typeChosen: true };
}
