"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { offlineMessage, primaryButton } from "./styles";

/**
 * "Dodaj obrok" for the home screen and a day's page. Without a connection the
 * add page would never load (there is no offline support), so the button says
 * so in place instead of navigating.
 */
export function AddMealButton({ day }: { day?: string }) {
  const router = useRouter();
  const [offline, setOffline] = useState(false);

  function open() {
    if (!navigator.onLine) {
      setOffline(true);
      return;
    }
    setOffline(false);
    router.push(day ? `/dodaj?datum=${day}` : "/dodaj");
  }

  return (
    <div>
      <button type="button" onClick={open} className={`w-full ${primaryButton}`}>
        Dodaj obrok
      </button>
      {offline && (
        <p role="alert" className="mt-3 rounded-xl bg-karton px-4 py-3 text-sm font-medium text-paprika-tamna">
          {offlineMessage}
        </p>
      )}
    </div>
  );
}
