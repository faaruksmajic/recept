"use client";

import { useState } from "react";
import { formatKcal, formatQuantity } from "@/domain/confirm";
import { searchDishes } from "@/domain/dishSearch";
import type { Dish } from "@/store/types";
import { inputClass } from "./styles";

/** Search over the base dishes (case and diacritics do not matter); a tap picks one. */
export function ManualPicker({ dishes, onPick, autoFocus }: { dishes: readonly Dish[]; onPick: (dish: Dish) => void; autoFocus?: boolean }) {
  const [query, setQuery] = useState("");
  const found = searchDishes(dishes, query);

  return (
    <div>
      <label htmlFor="dish-search" className="sr-only">
        Pretraži jela
      </label>
      <input
        id="dish-search"
        type="search"
        autoComplete="off"
        autoFocus={autoFocus}
        placeholder="Pretraži jela, npr. burek"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={inputClass}
      />
      <ul className="mt-2 max-h-80 divide-y divide-siva/15 overflow-y-auto rounded-xl bg-papir">
        {found.map((dish) => (
          <li key={dish.id}>
            <button
              type="button"
              onClick={() => onPick(dish)}
              className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-2.5 text-left active:bg-karton"
            >
              <span className="text-base text-tinta">{dish.name}</span>
              <span className="shrink-0 text-sm text-siva">
                {formatKcal(dish.kcal)} kcal / {formatQuantity(1)} {dish.unit}
              </span>
            </button>
          </li>
        ))}
        {found.length === 0 && <li className="px-4 py-3 text-sm text-siva">Nema jela s tim nazivom.</li>}
      </ul>
    </div>
  );
}
