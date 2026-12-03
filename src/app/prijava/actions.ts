"use server";

import { redirect } from "next/navigation";
import { passwordMatches, WRONG_PASSWORD_DELAY_MS } from "@/auth/password";
import { startSession } from "@/auth/session";
import { env } from "@/env";

export type SignInState = { error?: string };

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function signInAction(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const password = formData.get("password");
  if (!passwordMatches(typeof password === "string" ? password : "", env().APP_PASSWORD)) {
    await sleep(WRONG_PASSWORD_DELAY_MS);
    return { error: "Pogrešna lozinka." };
  }
  await startSession();
  redirect("/");
}
