/**
 * Finding dishes by name. Matching ignores case and the Bosnian diacritics
 * (č, ć, š, ž, đ) and looks at alternative names too, so "cevapi" finds
 * "Ćevapi" and "pita sa zeljem" finds "Zeljanica".
 */
import type { Dish } from "@/store/types";

function normalizeWith(text: string, dj: string): string {
  return text
    .toLowerCase()
    .replace(/đ/g, dj)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Lowercase, without diacritics (đ becomes dj), punctuation and extra spaces collapsed to one space. */
export function normalizeDishName(text: string): string {
  return normalizeWith(text, "dj");
}

/** Normalized forms of a dish's name and alternative names; đ is also written as plain d, as people often type it. */
function dishKeys(dish: Dish): Set<string> {
  const keys = new Set<string>();
  for (const name of [dish.name, ...dish.altNames]) {
    keys.add(normalizeWith(name, "dj"));
    keys.add(normalizeWith(name, "d"));
  }
  keys.delete("");
  return keys;
}

/** 0 exact, 1 starts with the query, 2 a later word starts with it, 3 contains it; null when none. */
function rank(key: string, query: string): number | null {
  if (key === query) return 0;
  if (key.startsWith(query)) return 1;
  if (key.includes(` ${query}`)) return 2;
  if (key.includes(query)) return 3;
  return null;
}

/**
 * Dishes whose name or alternative name contains the query, best match first:
 * exact, then prefix, then a word starting with the query, then anywhere;
 * equal matches by name. An empty query returns all dishes in the given order.
 */
export function searchDishes(dishes: readonly Dish[], query: string): Dish[] {
  const q = normalizeDishName(query);
  if (!q) return [...dishes];
  const found: { dish: Dish; rank: number }[] = [];
  for (const dish of dishes) {
    let best: number | null = null;
    for (const key of dishKeys(dish)) {
      const r = rank(key, q);
      if (r !== null && (best === null || r < best)) best = r;
    }
    if (best !== null) found.push({ dish, rank: best });
  }
  return found.sort((a, b) => a.rank - b.rank || a.dish.name.localeCompare(b.dish.name, "bs")).map((f) => f.dish);
}

/** The dish whose whole name or alternative name equals `name` after normalizing, so a new dish is not saved twice. */
export function findDishByName(dishes: readonly Dish[], name: string): Dish | undefined {
  const q = normalizeDishName(name);
  if (!q) return undefined;
  return dishes.find((dish) => dishKeys(dish).has(q));
}
