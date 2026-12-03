import Link from "next/link";
import { AddMealButton } from "@/components/meal/AddMealButton";
import { APP_NAME } from "@/config/app";
import { dayLabel, todayKey } from "@/domain/day";
import type { DayKey } from "@/domain/meal";
import { DayNav } from "./DayNav";
import { DaySummary } from "./DaySummary";
import { loadDay } from "./loadDay";
import { MealList } from "./MealList";

/** One day: today on the home screen, an earlier day on its own page. Callers check the session first. */
export async function DayView({ day }: { day: DayKey }) {
  const today = todayKey();
  const { eaten, goal, left, meals } = await loadDay(day);

  return (
    <main className="pb-12">
      <header className="flex items-center justify-between">
        <p className="text-sm font-medium text-siva">{APP_NAME}</p>
        <Link href="/profil" className="inline-flex min-h-11 items-center text-sm font-semibold text-paprika">
          Profil
        </Link>
      </header>
      <DayNav day={day} today={today} label={dayLabel(day, today)} />
      <div className="mt-3">
        <DaySummary eaten={eaten} goal={goal} left={left} />
      </div>
      <div className="mt-4">
        <AddMealButton day={day === today ? undefined : day} />
      </div>
      <div className="mt-7">
        <MealList meals={meals} />
      </div>
    </main>
  );
}
