"use client";

import { useActionState } from "react";
import { APP_NAME } from "@/config/app";
import { signInAction, type SignInState } from "./actions";

export default function PrijavaPage() {
  const [state, action, pending] = useActionState<SignInState, FormData>(signInAction, {});

  return (
    <main className="flex min-h-[80dvh] flex-col justify-center py-10">
      <h1 className="text-center text-3xl font-semibold tracking-tight text-tinta">{APP_NAME}</h1>
      <p className="mt-2 text-center text-siva">Unesite lozinku da nastavite.</p>

      <form action={action} className="mt-8 rounded-2xl bg-karton p-5">
        <label htmlFor="password" className="block text-sm font-medium text-tinta">
          Lozinka
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          autoFocus
          required
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "password-error" : undefined}
          className="mt-2 block h-12 w-full rounded-xl border border-siva/40 bg-papir px-4 text-base text-tinta outline-none focus:border-paprika focus:ring-2 focus:ring-paprika/30"
        />
        {state.error && (
          <p id="password-error" role="alert" className="mt-2 text-sm font-medium text-paprika-tamna">
            {state.error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="mt-5 h-12 w-full rounded-xl bg-paprika text-base font-semibold text-papir transition-colors hover:bg-paprika-tamna active:bg-paprika-tamna disabled:opacity-60"
        >
          {pending ? "Prijava…" : "Prijavi se"}
        </button>
      </form>
    </main>
  );
}
