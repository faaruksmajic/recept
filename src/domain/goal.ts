/**
 * The daily goal. It is computed from the profile with the Mifflin-St Jeor
 * formula times an activity factor, minus the deficit for the chosen pace
 * (7700 kcal per kg), never below 1500 kcal for men and 1200 for women.
 * Protein is 2 g per kg of body weight, fat 25% of kcal and carbs the rest.
 *
 * Each of the four values can be set by hand on its own; a hand-set value
 * does not change the others. A recalculation clears every hand-set value.
 * Both add a new goal version valid from the day of the change, so earlier
 * days keep the goal they had.
 */
import type { ActivityLevel, GoalVersion, Profile, Sex } from "@/store/types";
import { MACRO_KEYS, type DayKey, type MacroKey, type Macros } from "./meal";

export const ACTIVITY_LEVELS = ["sedentary", "light", "moderate", "active", "veryActive"] as const satisfies readonly ActivityLevel[];

const ACTIVITY_FACTOR: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  veryActive: 1.9,
};

const KCAL_PER_KG = 7700;
const KCAL_FLOOR: Record<Sex, number> = { m: 1500, f: 1200 };
const PROTEIN_G_PER_KG = 2;
const FAT_SHARE = 0.25;

export function computeGoal(p: Profile): Macros {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === "m" ? 5 : -161);
  const deficit = (p.paceKgPerWeek * KCAL_PER_KG) / 7;
  const raw = bmr * ACTIVITY_FACTOR[p.activity] - deficit;
  const kcal = Math.round(Math.max(raw, KCAL_FLOOR[p.sex]) / 10) * 10;
  const protein = Math.round(PROTEIN_G_PER_KG * p.weightKg);
  const fat = Math.round((FAT_SHARE * kcal) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, carbs, fat };
}

/** A freshly computed goal with no hand-set values. */
export function recalculatedGoal(profile: Profile, day: DayKey): GoalVersion {
  return { ...computeGoal(profile), manual: [], validFrom: day };
}

/**
 * The goal after the user entered values: every value that differs from
 * `base` is taken as hand-set, the others stay as they were (with their
 * earlier hand-set marks). Null when nothing changed.
 */
export function withManualValues(base: Macros & { manual: MacroKey[] }, entered: Macros, day: DayKey): GoalVersion | null {
  const changed = MACRO_KEYS.filter((k) => entered[k] !== base[k]);
  if (changed.length === 0) return null;
  const manual = MACRO_KEYS.filter((k) => base.manual.includes(k) || changed.includes(k));
  return { kcal: entered.kcal, protein: entered.protein, carbs: entered.carbs, fat: entered.fat, manual, validFrom: day };
}

type Fields = Record<string, string | null | undefined>;

/** A number typed on a phone; Bosnian keyboards give a decimal comma. */
function toNumber(value: string | null | undefined): number {
  const text = (value ?? "").trim().replace(",", ".");
  return text === "" ? NaN : Number(text);
}

const isSex = (v: unknown): v is Sex => v === "m" || v === "f";
const isActivity = (v: unknown): v is ActivityLevel => (ACTIVITY_LEVELS as readonly unknown[]).includes(v);

export function readProfile(fields: Fields): { profile: Profile } | { error: string } {
  const weightKg = toNumber(fields.weightKg);
  const heightCm = toNumber(fields.heightCm);
  const age = toNumber(fields.age);
  const paceKgPerWeek = toNumber(fields.paceKgPerWeek);
  const { sex, activity } = fields;

  if (!(weightKg > 0)) return { error: "Unesite težinu u kilogramima, veću od nule." };
  if (!(heightCm > 0)) return { error: "Unesite visinu u centimetrima, veću od nule." };
  if (!(age > 0)) return { error: "Unesite godine." };
  if (!isSex(sex)) return { error: "Odaberite spol." };
  if (!isActivity(activity)) return { error: "Odaberite nivo aktivnosti." };
  if (!(paceKgPerWeek >= 0)) return { error: "Odaberite tempo mršavljenja." };

  return { profile: { weightKg, heightCm, age, sex, activity, paceKgPerWeek } };
}

export function readGoalValues(fields: Fields): { values: Macros } | { error: string } {
  const values = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const key of MACRO_KEYS) {
    const n = toNumber(fields[key]);
    if (!(n >= 0)) return { error: "Ciljne vrijednosti moraju biti brojevi, nula ili veći." };
    values[key] = Math.round(n);
  }
  return { values };
}
