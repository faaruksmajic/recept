import Link from "next/link";
import { isRecognitionAvailable } from "@/ai";
import { requireSession } from "@/auth/session";
import { AddMealFlow } from "@/components/meal/AddMealFlow";
import { dayPath, parseDayKey, todayKey } from "@/domain/day";
import { getStore } from "@/store";

export default async function DodajPage({ searchParams }: { searchParams: Promise<{ datum?: string | string[] }> }) {
  await requireSession();
  const { datum } = await searchParams;
  const day = parseDayKey(typeof datum === "string" ? datum : null);
  const dishes = await getStore().listDishes();
  const today = todayKey();
  // Back to the day the entry was opened from; a future date has no page of its own.
  const back = day && day < today ? dayPath(day, today) : "/";

  return (
    <main className="py-6">
      <Link href={back} className="inline-flex min-h-11 items-center text-sm font-medium text-paprika">
        ← Nazad
      </Link>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight text-tinta">Dodaj obrok</h1>
      <div className="mt-1">
        <AddMealFlow dishes={dishes} day={day} recognitionAvailable={isRecognitionAvailable()} />
      </div>
    </main>
  );
}
