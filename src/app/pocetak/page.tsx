import { requireSession } from "@/auth/session";
import { SetupForm } from "@/components/GoalForm";

export default async function PocetakPage() {
  await requireSession();
  return (
    <main className="py-6">
      <h1 className="text-2xl font-semibold tracking-tight text-tinta">Dobro došli</h1>
      <p className="mt-1 text-siva">Unesite svoje podatke da izračunamo vaš dnevni cilj.</p>
      <div className="mt-6 pb-10">
        <SetupForm />
      </div>
    </main>
  );
}
