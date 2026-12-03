"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/auth/session";
import { todayKey } from "@/domain/day";
import { readGoalValues, readProfile, recalculatedGoal, withManualValues } from "@/domain/goal";
import { getStore } from "@/store";

export type ProfileState = { error?: string; message?: string };

const fieldsOf = (formData: FormData) =>
  Object.fromEntries([...formData.entries()].map(([k, v]) => [k, typeof v === "string" ? v : null]));

/**
 * Saves the profile. Only with `intent=recalculate` is the goal computed
 * anew (clearing hand-set values); a plain save leaves the goal as it is.
 */
export async function saveProfileAction(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  await requireSession();
  const read = readProfile(fieldsOf(formData));
  if ("error" in read) return { error: read.error };

  const store = getStore();
  await store.saveProfile(read.profile);
  const recalculate = formData.get("intent") === "recalculate";
  if (recalculate) await store.addGoalVersion(recalculatedGoal(read.profile, todayKey()));

  revalidatePath("/", "layout");
  return { message: recalculate ? "Podaci su spremljeni, a cilj je ponovo izračunat." : "Podaci su spremljeni. Cilj je ostao isti." };
}

/** Values that differ from the current goal become hand-set in a new version valid from today. */
export async function saveGoalAction(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  await requireSession();
  const read = readGoalValues(fieldsOf(formData));
  if ("error" in read) return { error: read.error };

  const store = getStore();
  const current = await store.currentGoal();
  if (!current) redirect("/pocetak");

  const next = withManualValues(current, read.values, todayKey());
  if (next) await store.addGoalVersion(next);

  revalidatePath("/", "layout");
  return { message: "Cilj je spremljen." };
}
