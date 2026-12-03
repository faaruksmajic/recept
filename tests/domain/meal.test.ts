import { describe, expect, it } from "vitest";
import { dayTotal, itemsTotal, remaining, type Meal, type MealItem } from "@/domain/meal";

const item = (name: string, kcal: number, protein: number, carbs: number, fat: number): MealItem => ({
  name,
  unit: "tanjir",
  quantity: 1,
  kcal,
  protein,
  carbs,
  fat,
});

const meal = (id: string, items: MealItem[]): Meal => ({
  id,
  eatenAt: "2026-12-03T11:00:00.000Z",
  day: "2026-12-03",
  type: "rucak",
  items,
});

describe("meal totals", () => {
  it("sums the items of one meal", () => {
    expect(itemsTotal([item("Grah", 400, 20, 50, 12), item("Hljeb", 150, 5, 30, 1)])).toEqual({
      kcal: 550,
      protein: 25,
      carbs: 80,
      fat: 13,
    });
  });

  it("sums every item of every meal in a day and lets remaining go negative", () => {
    const meals = [
      meal("a", [item("Burek", 900, 30, 70, 55), item("Jogurt", 150, 8, 12, 8)]),
      meal("b", [item("Ćevapi", 1000, 60, 60, 55)]),
    ];
    const eaten = dayTotal(meals);
    expect(eaten).toEqual({ kcal: 2050, protein: 98, carbs: 142, fat: 118 });
    expect(remaining({ kcal: 1800, protein: 160, carbs: 150, fat: 50 }, eaten)).toEqual({
      kcal: -250,
      protein: 62,
      carbs: 8,
      fat: -68,
    });
  });

  it("gives zero for a day without meals", () => {
    expect(dayTotal([])).toEqual({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
  });
});
