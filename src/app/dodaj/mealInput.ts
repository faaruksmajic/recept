/**
 * A meal as the confirm screen submits it, for adding and for editing.
 * Kept out of the "use server" files, which may export only actions.
 */
import { z } from "zod";
import { portionValues } from "@/domain/confirm";
import { instantAt, parseDayKey, todayKey } from "@/domain/day";
import { findDishByName } from "@/domain/dishSearch";
import { MEAL_TYPES, type MealItem } from "@/domain/meal";
import type { MealInput, Store } from "@/store";

const amount = z.number().finite().nonnegative();

export const MealFormSchema = z.object({
  id: z.string().min(1).max(100),
  // A future day has no page yet, so a meal dated there could not be seen or edited.
  date: z.string().refine((d) => parseDayKey(d) !== null && d <= todayKey()),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  type: z.enum(MEAL_TYPES),
  items: z
    .array(
      z.object({
        dishId: z.string().min(1).nullable(),
        name: z.string().trim().min(1).max(100),
        unit: z.string().trim().min(1).max(40),
        quantity: z.number().finite().positive().max(1000),
        perUnit: z.object({ kcal: amount, protein: amount, carbs: amount, fat: amount }),
        saveToBase: z.boolean(),
      }),
    )
    .min(1)
    .max(50),
});

export type MealForm = z.infer<typeof MealFormSchema>;
export type MealFormInput = z.input<typeof MealFormSchema>;
export type MealFormResult = { error: string };

/**
 * The meal to store: each item keeps a copy of its values for the whole
 * portion. A dish marked for the base is added there unless a dish with the
 * same name already exists, which is then used instead.
 */
export async function toMealInput(store: Store, meal: MealForm): Promise<MealInput> {
  let dishes = meal.items.some((i) => i.saveToBase && !i.dishId) ? await store.listDishes() : [];
  const items: MealItem[] = [];
  for (const item of meal.items) {
    let dishId = item.dishId;
    if (!dishId && item.saveToBase) {
      const existing = findDishByName(dishes, item.name);
      if (existing) {
        dishId = existing.id;
      } else {
        const dish = await store.addDish({
          name: item.name,
          altNames: [],
          unit: item.unit,
          gramsPerUnit: 0,
          source: "korisnik",
          ...item.perUnit,
        });
        dishes = [...dishes, dish];
        dishId = dish.id;
      }
    }
    items.push({ dishId, name: item.name, unit: item.unit, quantity: item.quantity, ...portionValues(item.perUnit, item.quantity) });
  }
  return { id: meal.id, eatenAt: instantAt(meal.date, meal.time).toISOString(), type: meal.type, items };
}
