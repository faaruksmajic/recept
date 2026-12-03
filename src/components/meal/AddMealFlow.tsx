"use client";

import { useState } from "react";
import { draftFromDish, draftFromSuggestion, initialMealTime, type DraftItem, type MealTime } from "@/domain/confirm";
import type { DayKey } from "@/domain/meal";
import type { SuggestedItem } from "@/domain/suggestion";
import type { Dish } from "@/store/types";
import { CaptureInput } from "./CaptureInput";
import { ConfirmItems } from "./ConfirmItems";

type Step = { kind: "capture" } | { kind: "confirm"; items: DraftItem[]; time: MealTime; mealId: string };

/** Photo or sentence first, the dish list when that fails, then the confirm screen. */
export function AddMealFlow({ dishes, day }: { dishes: Dish[]; day: DayKey | null }) {
  const [step, setStep] = useState<Step>({ kind: "capture" });

  // The meal id is made once per confirm screen, so submitting it again stores one meal.
  const confirm = (items: DraftItem[]) =>
    setStep({ kind: "confirm", items, time: initialMealTime(new Date(), day), mealId: crypto.randomUUID() });

  if (step.kind === "confirm") {
    return (
      <>
        <p className="mb-4 text-siva">Provjeri porcije i vrijeme, pa spremi.</p>
        <ConfirmItems
        key={step.mealId}
        initialItems={step.items}
        initialTime={step.time}
        dishes={dishes}
        mealId={step.mealId}
        onCancel={() => setStep({ kind: "capture" })}
        />
      </>
    );
  }

  return (
    <>
      <p className="mb-4 text-siva">Slikaj tanjir ili napiši šta si jeo.</p>
      <CaptureInput
      dishes={dishes}
      onRecognized={(items: SuggestedItem[]) => confirm(items.map((item) => draftFromSuggestion(item, crypto.randomUUID())))}
      onPick={(dish) => confirm([draftFromDish(dish, crypto.randomUUID())])}
      />
    </>
  );
}
