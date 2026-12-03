"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/auth/session";
import { todayKey } from "@/domain/day";
import { readGoalValues, readProfile, recalculatedGoal, withManualValues } from "@/domain/goal";
import { getStore } from "@/store";

export type SetupState = { error?: string };

const fieldsOf = (formData: FormData) =>
  Object.fromEntries([...formData.entries()].map(([k, v]) => [k, typeof v === "string" ? v : null]));

/** Saves the profile and the goal shown on the form; values the user changed from the computed ones count as hand-set. */
export async function finishSetupAction(_prev: SetupState, formData: FormData): Promise<SetupState> {
  await requireSession();
  const fields = fieldsOf(formData);

  const read = readProfile(fields);
  if ("error" in read) return { error: read.error };
  const goal = readGoalValues(fields);
  if ("error" in goal) return { error: goal.error };

  const day = todayKey();
  const computed = recalculatedGoal(read.profile, day);
  const store = getStore();
  await store.saveProfile(read.profile);
  await store.addGoalVersion(withManualValues(computed, goal.values, day) ?? computed);
  revalidatePath("/");
  redirect("/");
}
