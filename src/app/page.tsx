import { redirect } from "next/navigation";
import { requireSession } from "@/auth/session";
import { DayView } from "@/components/day/DayView";
import { todayKey } from "@/domain/day";
import { getStore } from "@/store";

export default async function HomePage() {
  await requireSession();
  if (!(await getStore().getProfile())) redirect("/pocetak");
  return <DayView day={todayKey()} />;
}
