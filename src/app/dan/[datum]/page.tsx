import { redirect } from "next/navigation";
import { requireSession } from "@/auth/session";
import { DayView } from "@/components/day/DayView";
import { parseDayKey, todayKey } from "@/domain/day";
import { getStore } from "@/store";

/** An earlier day. Today, a future day or a malformed date goes to the home screen. */
export default async function DayPage({ params }: { params: Promise<{ datum: string }> }) {
  await requireSession();
  if (!(await getStore().getProfile())) redirect("/pocetak");
  const day = parseDayKey((await params).datum);
  if (!day || day >= todayKey()) redirect("/");
  return <DayView day={day} />;
}
