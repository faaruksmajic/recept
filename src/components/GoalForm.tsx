"use client";

import { useActionState, useState } from "react";
import { finishSetupAction, type SetupState } from "@/app/pocetak/actions";
import { saveGoalAction, saveProfileAction, type ProfileState } from "@/app/profil/actions";
import { computeGoal, readProfile } from "@/domain/goal";
import { MACRO_KEYS, type MacroKey, type Macros } from "@/domain/meal";
import type { ActivityLevel, Profile } from "@/store/types";

const ACTIVITY_OPTIONS: { value: ActivityLevel; label: string; hint: string }[] = [
  { value: "sedentary", label: "Sjedilački", hint: "Uglavnom sjedite, malo hodanja." },
  { value: "light", label: "Lagano aktivan", hint: "Trening ili duža šetnja 1–3 puta sedmično." },
  { value: "moderate", label: "Umjereno aktivan", hint: "Trening 3–5 puta sedmično." },
  { value: "active", label: "Vrlo aktivan", hint: "Naporan trening 6–7 puta sedmično." },
  { value: "veryActive", label: "Izuzetno aktivan", hint: "Fizički posao uz trening ili dva treninga dnevno." },
];

const PACE_OPTIONS = [
  { value: "0.25", label: "0,25 kg" },
  { value: "0.5", label: "0,5 kg" },
  { value: "0.75", label: "0,75 kg" },
  { value: "1", label: "1 kg" },
];

const GOAL_LABELS: Record<MacroKey, { label: string; unit: string }> = {
  kcal: { label: "Kalorije", unit: "kcal" },
  protein: { label: "Protein", unit: "g" },
  carbs: { label: "Ugljikohidrati", unit: "g" },
  fat: { label: "Masti", unit: "g" },
};

type ProfileDraft = Record<"weightKg" | "heightCm" | "age" | "sex" | "activity" | "paceKgPerWeek", string>;

const EMPTY_DRAFT: ProfileDraft = { weightKg: "", heightCm: "", age: "", sex: "", activity: "", paceKgPerWeek: "0.5" };

const draftOf = (p: Profile): ProfileDraft => ({
  weightKg: String(p.weightKg).replace(".", ","),
  heightCm: String(p.heightCm).replace(".", ","),
  age: String(p.age),
  sex: p.sex,
  activity: p.activity,
  paceKgPerWeek: String(p.paceKgPerWeek),
});

const inputClass =
  "mt-1.5 block h-12 w-full rounded-xl border border-siva/40 bg-papir px-4 text-base text-tinta outline-none focus:border-paprika focus:ring-2 focus:ring-paprika/30";
const cardClass = "rounded-2xl bg-karton p-5";
const primaryButton =
  "h-12 w-full rounded-xl bg-paprika text-base font-semibold text-papir transition-colors hover:bg-paprika-tamna active:bg-paprika-tamna disabled:opacity-60";
const secondaryButton =
  "h-12 w-full rounded-xl border border-tinta/20 bg-papir text-base font-semibold text-tinta transition-colors hover:bg-karton disabled:opacity-60";

function Feedback({ state }: { state: { error?: string; message?: string } }) {
  if (state.error)
    return (
      <p role="alert" className="mt-4 text-sm font-medium text-paprika-tamna">
        {state.error}
      </p>
    );
  if (state.message)
    return (
      <p role="status" className="mt-4 text-sm font-medium text-maslina">
        {state.message}
      </p>
    );
  return null;
}

function NumberField(props: {
  name: string;
  label: string;
  unit: string;
  value: string;
  onChange: (value: string) => void;
  decimal?: boolean;
}) {
  const id = `field-${props.name}`;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-tinta">
        {props.label} <span className="font-normal text-siva">({props.unit})</span>
      </label>
      <input
        id={id}
        name={props.name}
        type="text"
        inputMode={props.decimal ? "decimal" : "numeric"}
        autoComplete="off"
        required
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className={inputClass}
      />
    </div>
  );
}

/** Weight, height, age, sex, activity and pace; controlled so the goal can follow it. */
function ProfileFields({ draft, onChange }: { draft: ProfileDraft; onChange: (draft: ProfileDraft) => void }) {
  const set = (key: keyof ProfileDraft) => (value: string) => onChange({ ...draft, [key]: value });
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <NumberField name="weightKg" label="Težina" unit="kg" decimal value={draft.weightKg} onChange={set("weightKg")} />
        <NumberField name="heightCm" label="Visina" unit="cm" decimal value={draft.heightCm} onChange={set("heightCm")} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <NumberField name="age" label="Godine" unit="godina" value={draft.age} onChange={set("age")} />
        <fieldset>
          <legend className="block text-sm font-medium text-tinta">Spol</legend>
          <div className="mt-1.5 grid h-12 grid-cols-2 gap-1 rounded-xl border border-siva/40 bg-papir p-1">
            {[
              { value: "m", label: "Muško" },
              { value: "f", label: "Žensko" },
            ].map((o) => (
              <label
                key={o.value}
                className="flex cursor-pointer items-center justify-center rounded-lg text-sm font-medium text-tinta has-[:checked]:bg-tinta has-[:checked]:text-papir has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-paprika/40"
              >
                <input
                  type="radio"
                  name="sex"
                  value={o.value}
                  required
                  checked={draft.sex === o.value}
                  onChange={() => set("sex")(o.value)}
                  className="sr-only"
                />
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <fieldset>
        <legend className="block text-sm font-medium text-tinta">Koliko ste aktivni?</legend>
        <div className="mt-1.5 space-y-2">
          {ACTIVITY_OPTIONS.map((o) => (
            <label
              key={o.value}
              className="flex cursor-pointer gap-3 rounded-xl border border-siva/30 bg-papir px-4 py-3 has-[:checked]:border-paprika has-[:checked]:ring-1 has-[:checked]:ring-paprika has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-paprika/40"
            >
              <input
                type="radio"
                name="activity"
                value={o.value}
                required
                checked={draft.activity === o.value}
                onChange={() => set("activity")(o.value)}
                className="mt-1 accent-paprika"
              />
              <span>
                <span className="block text-base font-medium text-tinta">{o.label}</span>
                <span className="block text-sm text-siva">{o.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="block text-sm font-medium text-tinta">Koliko želite skinuti sedmično?</legend>
        <div className="mt-1.5 grid grid-cols-4 gap-2">
          {PACE_OPTIONS.map((o) => (
            <label
              key={o.value}
              className="flex h-12 cursor-pointer items-center justify-center rounded-xl border border-siva/30 bg-papir text-sm font-medium text-tinta has-[:checked]:border-tinta has-[:checked]:bg-tinta has-[:checked]:text-papir has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-paprika/40"
            >
              <input
                type="radio"
                name="paceKgPerWeek"
                value={o.value}
                required
                checked={draft.paceKgPerWeek === o.value}
                onChange={() => set("paceKgPerWeek")(o.value)}
                className="sr-only"
              />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

function GoalFields({ values, onChange }: { values: Record<MacroKey, string>; onChange: (key: MacroKey, value: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {MACRO_KEYS.map((key) => (
        <NumberField
          key={key}
          name={key}
          label={GOAL_LABELS[key].label}
          unit={GOAL_LABELS[key].unit}
          value={values[key]}
          onChange={(v) => onChange(key, v)}
        />
      ))}
    </div>
  );
}

const asStrings = (m: Macros): Record<MacroKey, string> => ({
  kcal: String(m.kcal),
  protein: String(m.protein),
  carbs: String(m.carbs),
  fat: String(m.fat),
});

/**
 * First run: the goal follows the entered data until the user changes one of
 * its values by hand; a changed value then stays as typed.
 */
export function SetupForm() {
  const [state, action, pending] = useActionState<SetupState, FormData>(finishSetupAction, {});
  const [draft, setDraft] = useState<ProfileDraft>(EMPTY_DRAFT);
  const [edited, setEdited] = useState<Partial<Record<MacroKey, string>>>({});

  const read = readProfile(draft);
  const computed = "profile" in read ? asStrings(computeGoal(read.profile)) : { kcal: "", protein: "", carbs: "", fat: "" };
  const shown = { ...computed, ...edited };

  return (
    <form action={action} className="space-y-5">
      <section className={cardClass}>
        <h2 className="text-lg font-semibold text-tinta">Vaši podaci</h2>
        <div className="mt-4">
          <ProfileFields draft={draft} onChange={setDraft} />
        </div>
      </section>

      <section className={cardClass}>
        <h2 className="text-lg font-semibold text-tinta">Dnevni cilj</h2>
        <p className="mt-1 text-sm text-siva">
          {"profile" in read
            ? "Izračunat iz vaših podataka. Svaku vrijednost možete promijeniti."
            : "Pojavit će se kad unesete svoje podatke."}
        </p>
        <div className="mt-4">
          <GoalFields values={shown} onChange={(key, value) => setEdited((e) => ({ ...e, [key]: value }))} />
        </div>
        <Feedback state={state} />
        <button type="submit" disabled={pending} className={`mt-5 ${primaryButton}`}>
          {pending ? "Spremanje…" : "Nastavi"}
        </button>
      </section>
    </form>
  );
}

/** Profile on its own: a plain save leaves the goal alone, "Izračunaj ponovo" computes it anew. */
export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(saveProfileAction, {});
  const [draft, setDraft] = useState<ProfileDraft>(() => draftOf(profile));

  return (
    <form action={action} className={cardClass}>
      <h2 className="text-lg font-semibold text-tinta">Vaši podaci</h2>
      <div className="mt-4">
        <ProfileFields draft={draft} onChange={setDraft} />
      </div>
      <Feedback state={state} />
      <div className="mt-5 grid gap-3">
        <button type="submit" name="intent" value="save" disabled={pending} className={secondaryButton}>
          Spremi podatke
        </button>
        <button type="submit" name="intent" value="recalculate" disabled={pending} className={primaryButton}>
          Izračunaj ponovo
        </button>
      </div>
      <p className="mt-3 text-sm text-siva">„Spremi podatke“ ne mijenja cilj. „Izračunaj ponovo“ računa novi cilj od danas.</p>
    </form>
  );
}

/** The current goal; a changed value is saved as set by hand, from today. */
export function GoalValuesForm({ goal }: { goal: Macros }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(saveGoalAction, {});
  const [values, setValues] = useState(() => asStrings(goal));
  // A recalculation in the profile form brings a new goal; show it in the inputs.
  const [shownGoal, setShownGoal] = useState(goal);
  if (MACRO_KEYS.some((k) => goal[k] !== shownGoal[k])) {
    setShownGoal(goal);
    setValues(asStrings(goal));
  }

  return (
    <form action={action} className={cardClass}>
      <h2 className="text-lg font-semibold text-tinta">Dnevni cilj</h2>
      <p className="mt-1 text-sm text-siva">Promijenjena vrijednost važi od danas, raniji dani zadržavaju svoj cilj.</p>
      <div className="mt-4">
        <GoalFields values={values} onChange={(key, value) => setValues((v) => ({ ...v, [key]: value }))} />
      </div>
      <Feedback state={state} />
      <button type="submit" disabled={pending} className={`mt-5 ${primaryButton}`}>
        {pending ? "Spremanje…" : "Spremi cilj"}
      </button>
    </form>
  );
}
