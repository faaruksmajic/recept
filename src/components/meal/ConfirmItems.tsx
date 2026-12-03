"use client";

import { useState, useTransition, type ReactNode } from "react";
import { saveMealAction } from "@/app/dodaj/actions";
import type { MealFormInput, MealFormResult } from "@/app/dodaj/mealInput";
import {
  draftFromDish,
  draftTotal,
  formatGrams,
  formatKcal,
  formatQuantity,
  itemValues,
  parseQuantity,
  PORTION_STEPS,
  withQuantity,
  type DraftItem,
  type MealTime,
} from "@/domain/confirm";
import { findDishByName } from "@/domain/dishSearch";
import type { Macros } from "@/domain/meal";
import type { Dish } from "@/store/types";
import { ManualPicker } from "./ManualPicker";
import { MealTimePicker } from "./MealTimePicker";
import { cardClass, primaryButton, secondaryButton } from "./styles";

function MacroLine({ values, className = "" }: { values: Macros; className?: string }) {
  return (
    <p className={`text-sm text-siva ${className}`}>
      <span className="font-semibold text-tinta">{formatKcal(values.kcal)} kcal</span> · P {formatGrams(values.protein)} g · U{" "}
      {formatGrams(values.carbs)} g · M {formatGrams(values.fat)} g
    </p>
  );
}

function ItemCard({
  item,
  dishes,
  onChange,
  onRemove,
  onSwap,
}: {
  item: DraftItem;
  dishes: readonly Dish[];
  onChange: (item: DraftItem) => void;
  onRemove: () => void;
  onSwap: () => void;
}) {
  const [text, setText] = useState(() => (item.quantity === null ? "" : formatQuantity(item.quantity)));
  const sameNameInBase = item.inBase ? undefined : findDishByName(dishes, item.name);
  const invalid = item.quantity === null;

  function setStep(step: number) {
    setText(formatQuantity(step));
    onChange(withQuantity(item, step));
  }

  return (
    <li className={cardClass}>
      <h3 className="text-lg font-semibold text-tinta">{item.name}</h3>
      <MacroLine values={itemValues(item)} className="mt-0.5" />

      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {PORTION_STEPS.map((step) => (
          <button
            key={step}
            type="button"
            aria-pressed={item.quantity === step}
            onClick={() => setStep(step)}
            className="h-11 rounded-lg border border-siva/30 bg-papir text-base font-medium text-tinta aria-pressed:border-tinta aria-pressed:bg-tinta aria-pressed:text-papir"
          >
            {formatQuantity(step)}
          </button>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <label htmlFor={`qty-${item.key}`} className="text-sm text-siva">
          Količina
        </label>
        <input
          id={`qty-${item.key}`}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          aria-invalid={invalid}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            onChange(withQuantity(item, parseQuantity(e.target.value)));
          }}
          className="h-11 w-20 rounded-lg border border-siva/40 bg-papir text-center text-base text-tinta outline-none focus:border-paprika focus:ring-2 focus:ring-paprika/30 aria-invalid:border-paprika"
        />
        <span className="text-sm text-tinta">{item.unit}</span>
      </div>
      {invalid && <p className="mt-1 text-sm font-medium text-paprika-tamna">Upiši količinu veću od nule.</p>}

      {!item.inBase &&
        (sameNameInBase ? (
          <div className="mt-3 rounded-xl bg-papir px-3 py-2.5 text-sm text-tinta">
            <p>„{sameNameInBase.name}“ već postoji u bazi.</p>
            <button
              type="button"
              onClick={() => onChange(draftFromDish(sameNameInBase, item.key, item.quantity))}
              className="mt-1 min-h-11 font-semibold text-paprika"
            >
              Koristi jelo iz baze
            </button>
          </div>
        ) : (
          <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-papir px-3 py-2 text-sm text-tinta">
            <input
              type="checkbox"
              checked={item.saveToBase}
              onChange={(e) => onChange({ ...item, saveToBase: e.target.checked })}
              className="size-5 accent-paprika"
            />
            <span>
              <span className="font-semibold">Spremi u bazu</span>
              <span className="block text-siva">Procjena, nije iz baze jela.</span>
            </span>
          </label>
        ))}

      <div className="mt-2 flex justify-end gap-5">
        <button type="button" onClick={onSwap} className="min-h-11 text-sm font-semibold text-tinta">
          Zamijeni jelo
        </button>
        <button type="button" onClick={onRemove} className="min-h-11 text-sm font-semibold text-paprika-tamna">
          Ukloni
        </button>
      </div>
    </li>
  );
}

/**
 * The confirm screen: portions, swapping, removing and adding items, the time
 * and type, and a live total. `mealId` is fixed for this screen, so a repeated
 * submit stores the meal once. Adding saves a new meal; editing passes its own
 * `submit` and a `footer` (the delete button).
 */
export function ConfirmItems({
  initialItems,
  initialTime,
  dishes,
  mealId,
  onCancel,
  submit = saveMealAction,
  footer,
}: {
  initialItems: DraftItem[];
  initialTime: MealTime;
  dishes: readonly Dish[];
  mealId: string;
  onCancel: () => void;
  submit?: (input: MealFormInput) => Promise<MealFormResult>;
  footer?: ReactNode;
}) {
  const [items, setItems] = useState(initialItems);
  const [when, setWhen] = useState(initialTime);
  /** The item whose dish is being swapped, "add" for a new item, or null. */
  const [picking, setPicking] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  const total = draftTotal(items);
  const canSave = items.length > 0 && items.every((i) => i.quantity !== null) && !saving;

  function pick(dish: Dish) {
    if (picking === "add") {
      setItems((list) => [...list, draftFromDish(dish, crypto.randomUUID())]);
    } else {
      setItems((list) => list.map((i) => (i.key === picking ? draftFromDish(dish, i.key, i.quantity) : i)));
    }
    setPicking(null);
  }

  function save() {
    if (!canSave) return;
    setError(null);
    startSaving(async () => {
      try {
        const result = await submit({
          id: mealId,
          date: when.date,
          time: when.time,
          type: when.type,
          items: items.map((i) => ({
            dishId: i.dishId,
            name: i.name,
            unit: i.unit,
            quantity: i.quantity ?? 0,
            perUnit: i.perUnit,
            saveToBase: !i.inBase && i.saveToBase,
          })),
        });
        if (result?.error) setError(result.error);
      } catch {
        setError(navigator.onLine ? "Spremanje nije uspjelo. Pokušaj ponovo." : "Nema interneta. Pokušaj ponovo kad se veza vrati.");
      }
    });
  }

  if (picking !== null) {
    return (
      <section className="pb-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tinta">{picking === "add" ? "Dodaj stavku" : "Zamijeni jelo"}</h2>
          <button type="button" onClick={() => setPicking(null)} className="min-h-11 text-sm font-semibold text-paprika">
            Nazad
          </button>
        </div>
        <div className="mt-3">
          <ManualPicker dishes={dishes} onPick={pick} autoFocus />
        </div>
      </section>
    );
  }

  return (
    <div className="pb-40">
      <ul className="space-y-3">
        {items.map((item) => (
          <ItemCard
            key={item.key}
            item={item}
            dishes={dishes}
            onChange={(next) => setItems((list) => list.map((i) => (i.key === item.key ? next : i)))}
            onRemove={() => setItems((list) => list.filter((i) => i.key !== item.key))}
            onSwap={() => setPicking(item.key)}
          />
        ))}
      </ul>
      {items.length === 0 && <p className="rounded-2xl bg-karton p-4 text-base text-siva">Nema stavki. Dodaj barem jednu.</p>}

      <button type="button" onClick={() => setPicking("add")} className={`mt-3 w-full ${secondaryButton}`}>
        Dodaj stavku
      </button>

      <section className={`mt-5 ${cardClass}`}>
        <h2 className="mb-3 text-base font-semibold text-tinta">Kada</h2>
        <MealTimePicker value={when} onChange={setWhen} />
      </section>

      <button type="button" onClick={onCancel} className="mt-4 min-h-11 w-full text-sm font-semibold text-siva">
        Odustani
      </button>
      {footer}

      <div className="fixed inset-x-0 bottom-0 border-t border-siva/20 bg-papir/95 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="mx-auto w-full max-w-md px-4">
          {error && (
            <p role="alert" className="mb-2 text-sm font-medium text-paprika-tamna">
              {error}
            </p>
          )}
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-lg font-semibold text-tinta">
                <span data-testid="ukupno-kcal">{formatKcal(total.kcal)}</span> kcal
              </p>
              <p className="truncate text-xs text-siva">
                P {formatGrams(total.protein)} g · U {formatGrams(total.carbs)} g · M {formatGrams(total.fat)} g
              </p>
            </div>
            <button type="button" onClick={save} disabled={!canSave} className={`shrink-0 ${primaryButton}`}>
              {saving ? "Spremam…" : "Spremi obrok"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
