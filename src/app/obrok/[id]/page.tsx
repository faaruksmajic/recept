import Link from "next/link";
import { redirect } from "next/navigation";
import { requireSession } from "@/auth/session";
import { EditMeal } from "@/components/meal/EditMeal";
import { draftsFromMeal, mealTimeOfMeal } from "@/domain/confirm";
import { dayPath, todayKey } from "@/domain/day";
import { getStore } from "@/store";

export default async function ObrokPage({ params }: { params: Promise<{ id: string }> }) {
  await requireSession();
  const store = getStore();
  const [meal, dishes] = await Promise.all([store.getMeal((await params).id), store.listDishes()]);
  if (!meal) redirect("/");
  const back = dayPath(meal.day, todayKey());

  return (
    <main className="py-6">
      <Link href={back} className="inline-flex min-h-11 items-center text-sm font-medium text-paprika">
        ← Nazad
      </Link>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight text-tinta">Izmijeni obrok</h1>
      <p className="mb-4 mt-1 text-siva">Promijeni porcije ili vrijeme, pa spremi.</p>
      <EditMeal mealId={meal.id} items={draftsFromMeal(meal)} time={mealTimeOfMeal(meal)} dishes={dishes} backHref={back} />
    </main>
  );
}
