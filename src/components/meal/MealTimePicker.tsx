"use client";

import { changeMealTime, changeMealType, MEAL_TYPE_LABELS, type MealTime } from "@/domain/confirm";
import { todayKey } from "@/domain/day";
import { MEAL_TYPES } from "@/domain/meal";
import { inputClass } from "./styles";

/** Date, time and meal type; the type follows the time until the user picks one. */
export function MealTimePicker({ value, onChange }: { value: MealTime; onChange: (value: MealTime) => void }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-medium text-tinta">
          Datum
          <input
            type="date"
            required
            max={todayKey()}
            value={value.date}
            onChange={(e) => e.target.value && onChange({ ...value, date: e.target.value })}
            className={`mt-1.5 ${inputClass}`}
          />
        </label>
        <label className="block text-sm font-medium text-tinta">
          Vrijeme
          <input
            type="time"
            required
            value={value.time}
            onChange={(e) => e.target.value && onChange(changeMealTime(value, e.target.value))}
            className={`mt-1.5 ${inputClass}`}
          />
        </label>
      </div>
      <fieldset>
        <legend className="text-sm font-medium text-tinta">Vrsta obroka</legend>
        <div className="mt-1.5 grid grid-cols-4 gap-1 rounded-xl border border-siva/40 bg-papir p-1">
          {MEAL_TYPES.map((type) => (
            <label
              key={type}
              className="flex h-11 cursor-pointer items-center justify-center rounded-lg text-sm font-medium text-tinta has-[:checked]:bg-tinta has-[:checked]:text-papir has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-paprika/40"
            >
              <input
                type="radio"
                name="mealType"
                value={type}
                checked={value.type === type}
                onChange={() => onChange(changeMealType(value, type))}
                className="sr-only"
              />
              {MEAL_TYPE_LABELS[type]}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
