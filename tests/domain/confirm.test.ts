import { describe, expect, it } from "vitest";
import {
  changeMealTime,
  changeMealType,
  draftFromSuggestion,
  draftsFromMeal,
  draftTotal,
  formatGrams,
  formatKcal,
  initialMealTime,
  itemValues,
  mealTimeOfMeal,
  parseQuantity,
  withQuantity,
} from "@/domain/confirm";
import type { SuggestedItem } from "@/domain/suggestion";

const burek: SuggestedItem = {
  dishId: "burek",
  name: "Burek",
  unit: "komad",
  quantity: 1,
  perUnit: { kcal: 560, protein: 22, carbs: 44, fat: 33 },
  inBase: true,
};
const ayran: SuggestedItem = {
  dishId: "jogurt",
  name: "Jogurt",
  unit: "čaša",
  quantity: 1,
  perUnit: { kcal: 150, protein: 8, carbs: 11, fat: 8 },
  inBase: true,
};

describe("confirm screen items", () => {
  it("doubles the item's values and the total when the burek portion goes from 1 to 2", () => {
    const items = [draftFromSuggestion(burek, "a"), draftFromSuggestion(ayran, "b")];
    expect(itemValues(items[0])).toEqual({ kcal: 560, protein: 22, carbs: 44, fat: 33 });
    expect(draftTotal(items)).toEqual({ kcal: 710, protein: 30, carbs: 55, fat: 41 });

    const doubled = [withQuantity(items[0], 2), items[1]];
    expect(itemValues(doubled[0])).toEqual({ kcal: 1120, protein: 44, carbs: 88, fat: 66 });
    expect(draftTotal(doubled)).toEqual({ kcal: 1270, protein: 52, carbs: 99, fat: 74 });
  });

  it("reads a typed portion with a comma or a dot and rejects anything that is not a positive number", () => {
    expect(parseQuantity("1,5")).toBe(1.5);
    expect(parseQuantity(" 0.5 ")).toBe(0.5);
    expect(parseQuantity("0")).toBeNull();
    expect(parseQuantity("-1")).toBeNull();
    expect(parseQuantity("abc")).toBeNull();
    expect(parseQuantity("")).toBeNull();
  });

  it("leaves an item with an invalid portion out of the total", () => {
    const items = [withQuantity(draftFromSuggestion(burek, "a"), null), draftFromSuggestion(ayran, "b")];
    expect(draftTotal(items).kcal).toBe(150);
  });

  it("shows whole kcal and at most one decimal for grams", () => {
    expect(formatKcal(419.6)).toBe("420");
    expect(formatGrams(12.34)).toBe("12,3");
    expect(formatGrams(12)).toBe("12");
  });
});

describe("meal time and type", () => {
  it("starts now in Sarajevo with the type for that hour, or on the day the entry came from", () => {
    const now = new Date("2026-12-03T17:05:00Z"); // 18:05 in Sarajevo
    expect(initialMealTime(now)).toEqual({ date: "2026-12-03", time: "18:05", type: "vecera", typeChosen: false });
    expect(initialMealTime(now, "2026-11-30").date).toBe("2026-11-30");
  });

  it("changes the type to lunch when an 18:00 entry is moved to 13:00, until the user picks a type", () => {
    const at18 = initialMealTime(new Date("2026-12-03T17:00:00Z"));
    expect(at18.type).toBe("vecera");
    const at13 = changeMealTime(at18, "13:00");
    expect(at13).toMatchObject({ time: "13:00", type: "rucak" });

    const picked = changeMealType(at13, "uzina");
    expect(changeMealTime(picked, "08:00")).toMatchObject({ time: "08:00", type: "uzina", typeChosen: true });
  });
});

describe("editing a saved meal", () => {
  const saved = {
    id: "m1",
    eatenAt: "2026-12-02T17:45:00.000Z",
    day: "2026-12-02",
    type: "uzina" as const,
    items: [
      { dishId: "hljeb", name: "Hljeb", unit: "kriška", quantity: 2, kcal: 160, protein: 5.4, carbs: 30, fat: 1.2 },
      { dishId: null, name: "Tufahija", unit: "komad", quantity: 0.5, kcal: 150, protein: 2, carbs: 22.5, fat: 5.5 },
    ],
  };

  it("starts from the stored copies, per unit, so a new portion scales them", () => {
    const [hljeb, tufahija] = draftsFromMeal(saved);
    expect(hljeb).toMatchObject({ dishId: "hljeb", quantity: 2, perUnit: { kcal: 80, protein: 2.7, carbs: 15, fat: 0.6 }, inBase: true });
    expect(itemValues(withQuantity(hljeb, 3))).toEqual({ kcal: 240, protein: 8.1, carbs: 45, fat: 1.8 });
    expect(tufahija).toMatchObject({ dishId: null, quantity: 0.5, perUnit: { kcal: 300, protein: 4, carbs: 45, fat: 11 }, inBase: false, saveToBase: false });
    expect(draftTotal(draftsFromMeal(saved))).toEqual({ kcal: 310, protein: 7.4, carbs: 52.5, fat: 6.7 });
  });

  it("keeps the meal's day, Sarajevo time and the type as chosen", () => {
    const when = mealTimeOfMeal(saved);
    expect(when).toEqual({ date: "2026-12-02", time: "18:45", type: "uzina", typeChosen: true });
    expect(changeMealTime(when, "13:00").type).toBe("uzina");
  });
});
