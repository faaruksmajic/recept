"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getRecognizer } from "@/ai";
import { MAX_IMAGE_BYTES } from "@/ai/limits";
import type { ImageMediaType, RecognizeError } from "@/ai/recognize";
import { requireSession } from "@/auth/session";
import { dayPath, todayKey } from "@/domain/day";
import { toSuggestedItems, type SuggestedItem } from "@/domain/suggestion";
import { getStore } from "@/store";
import { MealFormSchema, toMealInput, type MealFormInput, type MealFormResult } from "./mealInput";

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

export type SaveMealInput = MealFormInput;
export type SaveMealResult = MealFormResult;

/**
 * Saves a confirmed meal and goes to the day it is on. The id comes from the
 * browser, so submitting the same meal again stores it once.
 */
export async function saveMealAction(input: SaveMealInput): Promise<SaveMealResult> {
  await requireSession();
  const parsed = MealFormSchema.safeParse(input);
  if (!parsed.success) return { error: "Obrok nije spremljen. Provjeri stavke i porcije." };
  const meal = parsed.data;
  const store = getStore();

  const saved = (await store.getMeal(meal.id)) ?? (await store.addMeal(await toMealInput(store, meal)));

  revalidatePath("/");
  revalidatePath("/dan/[datum]", "page");
  redirect(dayPath(saved.day, todayKey()));
}
