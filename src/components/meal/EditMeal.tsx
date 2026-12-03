"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteMealAction, updateMealAction } from "@/app/obrok/[id]/actions";
import type { DraftItem, MealTime } from "@/domain/confirm";
import type { Dish } from "@/store/types";
import { ConfirmItems } from "./ConfirmItems";
import { primaryButton, secondaryButton } from "./styles";

/** Deleting takes a second tap on "Da, obriši". */
function DeleteMeal({ mealId }: { mealId: string }) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, startDeleting] = useTransition();

  function remove() {
    setError(null);
    startDeleting(async () => {
      try {
        await deleteMealAction(mealId);
      } catch {
        setError(navigator.onLine ? "Brisanje nije uspjelo. Pokušaj ponovo." : "Nema interneta. Pokušaj ponovo kad se veza vrati.");
      }
    });
  }

  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className={`mt-6 w-full ${secondaryButton.replace("text-tinta", "text-paprika-tamna")}`}>
        Obriši obrok
      </button>
    );
  }

  return (
    <div role="alertdialog" aria-label="Obrisati obrok?" className="mt-6 rounded-2xl bg-karton p-4">
      <p className="text-base font-medium text-tinta">Obrisati ovaj obrok? To se ne može vratiti.</p>
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-paprika-tamna">
          {error}
        </p>
      )}
      <div className="mt-3 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => setAsking(false)} disabled={deleting} className={secondaryButton}>
          Ne
        </button>
        <button type="button" onClick={remove} disabled={deleting} className={primaryButton}>
          {deleting ? "Brišem…" : "Da, obriši"}
        </button>
      </div>
    </div>
  );
}

/** A saved meal on the confirm screen: change portions, items, time or type, or delete it. */
export function EditMeal({
  mealId,
  items,
  time,
  dishes,
  backHref,
}: {
  mealId: string;
  items: DraftItem[];
  time: MealTime;
  dishes: Dish[];
  backHref: string;
}) {
  const router = useRouter();
  return (
    <ConfirmItems
      initialItems={items}
      initialTime={time}
      dishes={dishes}
      mealId={mealId}
      submit={updateMealAction}
      onCancel={() => router.push(backHref)}
      footer={<DeleteMeal mealId={mealId} />}
    />
  );
}
