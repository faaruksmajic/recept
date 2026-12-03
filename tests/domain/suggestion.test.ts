import { describe, expect, it } from "vitest";
import { SEED_DISHES } from "@/data/dishes";
import { toSuggestedItems } from "@/domain/suggestion";

const grah = SEED_DISHES.find((d) => d.id === "grah-sa-suhim-mesom")!;
const hljeb = SEED_DISHES.find((d) => d.id === "hljeb")!;

describe("toSuggestedItems", () => {
  it("prices recognized base dishes from the base, times the quantity", () => {
    const items = toSuggestedItems(
      [
        { dishId: "grah-sa-suhim-mesom", name: "grah", unit: "tanjir", quantity: 1, estimate: null },
        { dishId: "hljeb", name: "hljeb", unit: "kriška", quantity: 2, estimate: null },
      ],
      SEED_DISHES,
    );
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ dishId: grah.id, name: grah.name, unit: grah.unit, quantity: 1, inBase: true });
    expect(items[0].perUnit).toEqual({ kcal: grah.kcal, protein: grah.protein, carbs: grah.carbs, fat: grah.fat });
    expect(items[1]).toMatchObject({ dishId: "hljeb", name: hljeb.name, quantity: 2, inBase: true });
    expect(items[1].perUnit.kcal).toBe(hljeb.kcal);
  });

  it("keeps the AI's own estimate for a dish that is not in the base, marked as such", () => {
    const [item] = toSuggestedItems(
      [{ dishId: null, name: "Tufahija", unit: "komad", quantity: 1, estimate: { kcal: 320, protein: 3, carbs: 52, fat: 11 } }],
      SEED_DISHES,
    );
    expect(item).toEqual({
      dishId: null,
      name: "Tufahija",
      unit: "komad",
      quantity: 1,
      perUnit: { kcal: 320, protein: 3, carbs: 52, fat: 11 },
      inBase: false,
    });
  });

  it("treats an id that is not in the base as an estimate instead of failing", () => {
    const [item] = toSuggestedItems(
      [{ dishId: "nepostojece-jelo", name: "Nešto", unit: "porcija", quantity: 1, estimate: { kcal: 200, protein: 5, carbs: 20, fat: 10 } }],
      SEED_DISHES,
    );
    expect(item).toMatchObject({ dishId: null, name: "Nešto", inBase: false });
    expect(item.perUnit.kcal).toBe(200);
  });

  it("drops items with zero or negative quantity, and unknown ids without an estimate", () => {
    const items = toSuggestedItems(
      [
        { dishId: "hljeb", name: "hljeb", unit: "kriška", quantity: 0, estimate: null },
        { dishId: "hljeb", name: "hljeb", unit: "kriška", quantity: -1, estimate: null },
        { dishId: "nepostojece-jelo", name: "x", unit: "porcija", quantity: 1, estimate: null },
      ],
      SEED_DISHES,
    );
    expect(items).toEqual([]);
  });
});
