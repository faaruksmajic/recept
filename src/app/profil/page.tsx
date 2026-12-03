import Link from "next/link";
import { redirect } from "next/navigation";
import { requireSession } from "@/auth/session";
import { GoalValuesForm, ProfileForm } from "@/components/GoalForm";
import { getStore } from "@/store";

export default async function ProfilPage() {
  await requireSession();
  const store = getStore();
  const [profile, goal] = await Promise.all([store.getProfile(), store.currentGoal()]);
  if (!profile || !goal) redirect("/pocetak");

  return (
    <main className="py-6">
      <Link href="/" className="text-sm font-medium text-paprika">
        ← Nazad
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-tinta">Profil</h1>
      <div className="mt-6 space-y-5 pb-10">
        <ProfileForm profile={profile} />
        <GoalValuesForm goal={goal} />
      </div>
    </main>
  );
}
