import { describe, expect, it } from "vitest";
import { ALCOHOLIC_DISH_IDS, SEED_DISHES } from "@/data/dishes";
import { findDishByName, normalizeDishName } from "@/domain/dishSearch";

describe("seed dishes", () => {
  it("has about 100 dishes with unique ids", () => {
    expect(SEED_DISHES.length).toBeGreaterThanOrEqual(90);
    expect(SEED_DISHES.length).toBeLessThanOrEqual(120);
    expect(new Set(SEED_DISHES.map((d) => d.id)).size).toBe(SEED_DISHES.length);
  });

  it.each(SEED_DISHES.map((d) => [d.name, d] as const))("%s has a unit, positive grams and kcal, and a source", (_, d) => {
    expect(d.unit.trim()).not.toBe("");
    expect(d.source.trim()).not.toBe("");
    expect(d.gramsPerUnit).toBeGreaterThan(0);
    expect(d.kcal).toBeGreaterThan(0);
    for (const v of [d.protein, d.carbs, d.fat]) expect(v).toBeGreaterThanOrEqual(0);
  });

  it.each(SEED_DISHES.filter((d) => !ALCOHOLIC_DISH_IDS.has(d.id)).map((d) => [d.name, d] as const))(
    "%s: kcal is within 15%% of 4·protein + 4·carbs + 9·fat",
    (_, d) => {
      const fromMacros = 4 * d.protein + 4 * d.carbs + 9 * d.fat;
      expect(Math.abs(d.kcal - fromMacros) / fromMacros).toBeLessThanOrEqual(0.15);
    },
  );

  it("marks only drinks with alcohol as alcoholic", () => {
    expect([...ALCOHOLIC_DISH_IDS].sort()).toEqual(["pivo", "rakija", "vino"]);
  });

  it("no two dishes share a normalized name or alternative name", () => {
    const owner = new Map<string, string>();
    for (const d of SEED_DISHES) {
      for (const n of [d.name, ...d.altNames]) {
        const key = normalizeDishName(n);
        const prev = owner.get(key);
        expect(prev === undefined || prev === d.id, `"${n}" is used by ${prev} and ${d.id}`).toBe(true);
        owner.set(key, d.id);
      }
    }
  });

  it("does not contain tufahija, which the user adds later", () => {
    expect(findDishByName(SEED_DISHES, "tufahija")).toBeUndefined();
  });

  it.each([
    "grah", "sarma", "japrak", "dolma", "musaka", "bosanski lonac", "begova čorba", "ćevapi", "pljeskavica",
    "sogan dolma", "ćufte", "gulaš", "piletina", "burek", "sirnica", "zeljanica", "krompiruša", "tikvenica",
    "riža", "krompir pire", "pomfrit", "kuhani krompir", "salata od kupusa", "paradajz salata", "šopska salata",
    "hljeb", "somun", "lepinja", "pogača", "kukuruzni hljeb", "kajmak", "mladi sir", "jogurt", "kiselo mlijeko",
    "mlijeko", "sir trapist", "kuhano jaje", "suho meso", "sudžuka", "pileći file", "junetina", "pastrmka",
    "jabuka", "banana", "kruška", "šljive", "grožđe", "lubenica", "baklava", "hurmašice", "ružice", "tulumbe",
    "palačinke", "bosanska kafa", "kafa s mlijekom", "čaj", "sok", "coca-cola", "pivo", "rakija", "med", "ajvar",
    "pekmez", "maslac", "ulje", "šećer",
  ])("covers %s", (name) => {
    expect(findDishByName(SEED_DISHES, name)).toBeDefined();
  });
});
