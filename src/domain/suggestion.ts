import type { RecognizedItem } from "@/ai/schema";
import type { Macros } from "@/domain/meal";
import type { Dish } from "@/store/types";

/** One line on the confirm screen before the meal is saved. */
export interface SuggestedItem {
  dishId: string | null;
  name: string;
  unit: string;
  quantity: number;
  /** Values for one unit; the item's total is perUnit × quantity. */
  perUnit: Macros;
  /** False when the values are the AI's estimate and the dish can be saved to the base. */
  inBase: boolean;
}

/**
 * Turns what the AI recognized into confirm-screen items. Dishes from the base
 * are priced from the base; anything else keeps the AI's estimate. Items that
 * cannot be priced or have no positive quantity are left out.
 */
export function toSuggestedItems(recognized: readonly RecognizedItem[], dishes: readonly Dish[]): SuggestedItem[] {
  const byId = new Map(dishes.map((d) => [d.id, d]));
  const items: SuggestedItem[] = [];
  for (const r of recognized) {
    if (!(r.quantity > 0)) continue;
    const dish = r.dishId ? byId.get(r.dishId) : undefined;
    if (dish) {
      items.push({
        dishId: dish.id,
        name: dish.name,
        unit: dish.unit,
        quantity: r.quantity,
        perUnit: { kcal: dish.kcal, protein: dish.protein, carbs: dish.carbs, fat: dish.fat },
        inBase: true,
      });
    } else if (r.estimate) {
      items.push({ dishId: null, name: r.name, unit: r.unit, quantity: r.quantity, perUnit: { ...r.estimate }, inBase: false });
    }
  }
  return items;
}
