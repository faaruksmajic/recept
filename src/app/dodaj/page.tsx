import Link from "next/link";
import { requireSession } from "@/auth/session";
import { AddMealFlow } from "@/components/meal/AddMealFlow";
import { parseDayKey } from "@/domain/day";
import { getStore } from "@/store";

export default async function DodajPage({ searchParams }: { searchParams: Promise<{ datum?: string | string[] }> }) {
  await requireSession();
  const { datum } = await searchParams;
  const day = parseDayKey(typeof datum === "string" ? datum : null);
  const dishes = await getStore().listDishes();

  return (
    <main className="py-6">
      <Link href="/" className="inline-flex min-h-11 items-center text-sm font-medium text-paprika">
        ← Nazad
      </Link>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight text-tinta">Dodaj obrok</h1>
      <div className="mt-1">
        <AddMealFlow dishes={dishes} day={day} />
      </div>
    </main>
  );
}
