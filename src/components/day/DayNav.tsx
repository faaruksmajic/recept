"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { addDays, dayPath, parseDayKey } from "@/domain/day";
import type { DayKey } from "@/domain/meal";

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={direction === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
    </svg>
  );
}

const arrow = "grid size-11 shrink-0 place-items-center rounded-full text-tinta transition-colors active:bg-karton";

/**
 * Previous and next day around the day's name. Tapping the name opens the
 * phone's date picker; days after today are not offered.
 */
export function DayNav({ day, today, label }: { day: DayKey; today: DayKey; label: string }) {
  const router = useRouter();
  const isToday = day === today;

  function jump(value: string) {
    const picked = parseDayKey(value);
    if (picked) router.push(dayPath(picked > today ? today : picked, today));
  }

  return (
    <div>
      <nav aria-label="Dani" className="flex items-center gap-1">
        <Link href={dayPath(addDays(day, -1), today)} aria-label="Prethodni dan" className={arrow}>
          <Chevron direction="left" />
        </Link>
        <div className="relative min-w-0 flex-1 text-center">
          <h1 className="truncate px-1 py-2 text-xl font-semibold tracking-tight text-tinta first-letter:uppercase">{label}</h1>
          <input
            type="date"
            aria-label="Izaberi dan"
            value={day}
            max={today}
            onChange={(e) => jump(e.target.value)}
            onClick={(e) => {
              try {
                e.currentTarget.showPicker();
              } catch {
                // Browsers without showPicker open the picker on tap anyway.
              }
            }}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </div>
        {isToday ? (
          <span className={`${arrow} invisible`} aria-hidden />
        ) : (
          <Link href={dayPath(addDays(day, 1), today)} aria-label="Sljedeći dan" className={arrow}>
            <Chevron direction="right" />
          </Link>
        )}
      </nav>
      {!isToday && (
        <div className="flex justify-center">
          <Link href="/" className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-paprika">
            Danas
          </Link>
        </div>
      )}
    </div>
  );
}
