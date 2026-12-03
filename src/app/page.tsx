import Link from "next/link";
import { redirect } from "next/navigation";
import { requireSession } from "@/auth/session";
import { AddMealButton } from "@/components/meal/AddMealButton";
import { APP_NAME } from "@/config/app";
import { getStore } from "@/store";

export default async function HomePage() {
  await requireSession();
  if (!(await getStore().getProfile())) redirect("/pocetak");

  return (
    <main className="py-8">
      <h1 className="text-2xl font-semibold">{APP_NAME}</h1>
      <div className="mt-6">
        <AddMealButton />
      </div>
      <Link href="/profil" className="mt-4 inline-block text-sm font-medium text-paprika">
        Profil
      </Link>
    </main>
  );
}
