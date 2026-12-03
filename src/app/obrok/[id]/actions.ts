"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { MealFormSchema, toMealInput, type MealFormInput, type MealFormResult } from "@/app/dodaj/mealInput";
import { requireSession } from "@/auth/session";
import { dayPath, todayKey } from "@/domain/day";
import { getStore } from "@/store";

/**
 * Replaces a saved meal's time, type and items with what the confirm screen
 * shows, then returns to the meal's (possibly new) day.
 */
export async function updateMealAction(input: MealFormInput): Promise<MealFormResult> {
  await requireSession();
  const parsed = MealFormSchema.safeParse(input);
  if (!parsed.success) return { error: "Izmjena nije spremljena. Provjeri stavke i porcije." };
  const store = getStore();
  if (!(await store.getMeal(parsed.data.id))) return { error: "Ovaj obrok više ne postoji." };

  const updated = await store.updateMeal(parsed.data.id, await toMealInput(store, parsed.data));
  if (!updated) return { error: "Ovaj obrok više ne postoji." };

  revalidatePath("/");
  revalidatePath("/dan/[datum]", "page");
  redirect(dayPath(updated.day, todayKey()));
}

/** Deletes a saved meal and returns to its day. */
export async function deleteMealAction(id: string): Promise<void> {
  await requireSession();
  const store = getStore();
  const meal = typeof id === "string" && id.length > 0 && id.length <= 100 ? await store.getMeal(id) : null;
  if (!meal) redirect("/");

  await store.deleteMeal(meal.id);
  revalidatePath("/");
  revalidatePath("/dan/[datum]", "page");
  redirect(dayPath(meal.day, todayKey()));
}
