import { describe, expect, it } from "vitest";
import { SEED_DISHES } from "@/data/dishes";
import { findDishByName, normalizeDishName, searchDishes } from "@/domain/dishSearch";
import type { Dish } from "@/store/types";

const dish = (id: string, name: string, altNames: string[] = []): Dish => ({
  id,
  name,
  altNames,
  unit: "komad",
  gramsPerUnit: 100,
  kcal: 100,
  protein: 5,
  carbs: 10,
  fat: 4.4,
  source: "test",
});

const names = (dishes: Dish[]) => dishes.map((d) => d.name);

describe("normalizeDishName", () => {
  it("lowercases and strips Bosnian diacritics, with đ as dj", () => {
    expect(normalizeDishName("Ćevapi u Somunu")).toBe("cevapi u somunu");
    expect(normalizeDishName("ŠLJIVE, Čaj i Žito")).toBe("sljive caj i zito");
    expect(normalizeDishName("Đuveč")).toBe("djuvec");
  });

  it("treats punctuation and repeated spaces as one space", () => {
    expect(normalizeDishName("  Coca-Cola   Zero ")).toBe("coca cola zero");
  });
});

describe("searchDishes", () => {
  it('"cevapi" finds Ćevapi', () => {
    expect(searchDishes(SEED_DISHES, "cevapi")[0]?.name).toBe("Ćevapi");
  });

  it('"pita sa zeljem" finds Zeljanica through its alternative name', () => {
    expect(searchDishes(SEED_DISHES, "pita sa zeljem")[0]?.name).toBe("Zeljanica");
  });

  it("ignores case and accepts đ written as dj or d", () => {
    expect(names(searchDishes(SEED_DISHES, "GROZDJE"))).toContain("Grožđe");
    expect(names(searchDishes(SEED_DISHES, "grozde"))).toContain("Grožđe");
    expect(names(searchDishes(SEED_DISHES, "grožđe"))).toContain("Grožđe");
  });

  it("ranks exact, then prefix, then word-start, then other matches", () => {
    const dishes = [dish("a", "Pita sa sirom"), dish("b", "Kisir"), dish("c", "Sirnica"), dish("d", "Sir")];
    expect(names(searchDishes(dishes, "sir"))).toEqual(["Sir", "Sirnica", "Pita sa sirom", "Kisir"]);
  });

  it("an exact alternative name outranks a prefix of another dish's name", () => {
    expect(searchDishes(SEED_DISHES, "grah")[0]?.name).toBe("Grah sa suhim mesom");
  });

  it("returns nothing when no name matches", () => {
    expect(searchDishes(SEED_DISHES, "tufahija")).toEqual([]);
  });
});

describe("findDishByName", () => {
  it("finds a dish whose name or alternative name equals the given name, ignoring case and diacritics", () => {
    expect(findDishByName(SEED_DISHES, "SIRNICA")?.id).toBe("sirnica");
    expect(findDishByName(SEED_DISHES, "Pita sa zeljem")?.id).toBe("zeljanica");
    expect(findDishByName(SEED_DISHES, "cevapi")?.id).toBe("cevapi");
  });

  it("does not match on a part of a name", () => {
    expect(findDishByName(SEED_DISHES, "pita")).toBeUndefined();
    expect(findDishByName(SEED_DISHES, "Tufahija")).toBeUndefined();
  });
});
