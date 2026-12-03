import { dayTotal, remaining, type DayKey, type Macros, type Meal } from "@/domain/meal";
import { getStore } from "@/store";

export interface DayData {
  day: DayKey;
  /** The goal valid on that day; null for a day before the first goal. */
  goal: Macros | null;
  meals: Meal[];
  eaten: Macros;
  /** Goal minus eaten, negative once exceeded; null without a goal. */
  left: Macros | null;
}

/** Everything the day screen shows. Callers check the session first. */
export async function loadDay(day: DayKey): Promise<DayData> {
  const store = getStore();
  const [version, meals] = await Promise.all([store.goalForDay(day), store.listMealsForDay(day)]);
  const goal = version ? { kcal: version.kcal, protein: version.protein, carbs: version.carbs, fat: version.fat } : null;
  const eaten = dayTotal(meals);
  return { day, goal, meals, eaten, left: goal ? remaining(goal, eaten) : null };
}
