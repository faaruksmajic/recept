"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getRecognizer } from "@/ai";
import { MAX_IMAGE_BYTES } from "@/ai/limits";
import type { ImageMediaType, RecognizeError } from "@/ai/recognize";
import { requireSession } from "@/auth/session";
import { portionValues } from "@/domain/confirm";
import { instantAt, parseDayKey } from "@/domain/day";
import { findDishByName } from "@/domain/dishSearch";
import { MEAL_TYPES, type MealItem } from "@/domain/meal";
import { toSuggestedItems, type SuggestedItem } from "@/domain/suggestion";
import { getStore } from "@/store";

const IMAGE_TYPES: readonly ImageMediaType[] = ["image/jpeg", "image/png", "image/webp"];

export type RecognizeMealResult =
  | { ok: true; items: SuggestedItem[] }
  | { ok: false; error: RecognizeError | "too_large" | "no_input" | "bad_image" };

/** Recognizes a meal from a photo or a sentence. Nothing is saved, and the photo is not kept. */
export async function recognizeMealAction(formData: FormData): Promise<RecognizeMealResult> {
  await requireSession();
  const image = formData.get("image");
  const text = formData.get("text");

  let input;
  if (image instanceof File && image.size > 0) {
    if (image.size > MAX_IMAGE_BYTES) return { ok: false, error: "too_large" };
    if (!IMAGE_TYPES.includes(image.type as ImageMediaType)) return { ok: false, error: "bad_image" };
    const imageBase64 = Buffer.from(await image.arrayBuffer()).toString("base64");
    input = { imageBase64, mediaType: image.type as ImageMediaType };
  } else if (typeof text === "string" && text.trim().length > 0) {
    input = { text: text.trim().slice(0, 500) };
  } else {
    return { ok: false, error: "no_input" };
  }

  const dishes = await getStore().listDishes();
  const result = await getRecognizer().recognize(input, dishes);
  if (!result.ok) return result;
  const items = toSuggestedItems(result.items, dishes);
  return items.length > 0 ? { ok: true, items } : { ok: false, error: "empty" };
}

const amount = z.number().finite().nonnegative();

const SaveMealSchema = z.object({
  id: z.string().min(1).max(100),
  date: z.string().refine((d) => parseDayKey(d) !== null),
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

export type SaveMealInput = z.input<typeof SaveMealSchema>;
export type SaveMealResult = { error: string };

/**
 * Saves a confirmed meal and goes to the home screen. Each item keeps a copy of
 * its values for the whole portion. A dish marked for the base is added there
 * unless a dish with the same name already exists, which is then used instead.
 * The id comes from the browser, so submitting the same meal again stores it once.
 */
export async function saveMealAction(input: SaveMealInput): Promise<SaveMealResult> {
  await requireSession();
  const parsed = SaveMealSchema.safeParse(input);
  if (!parsed.success) return { error: "Obrok nije spremljen. Provjeri stavke i porcije." };
  const meal = parsed.data;
  const store = getStore();

  if (!(await store.getMeal(meal.id))) {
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
    await store.addMeal({ id: meal.id, eatenAt: instantAt(meal.date, meal.time).toISOString(), type: meal.type, items });
  }

  revalidatePath("/");
  redirect("/");
}
