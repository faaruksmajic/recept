/**
 * Day rules. A day runs from midnight to midnight in Europe/Sarajevo while
 * the server runs on UTC, so every day key is computed in that zone.
 */
import type { DayKey, MealType } from "./meal";

export const TIME_ZONE = "Europe/Sarajevo";

const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

const partsFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

const toDate = (instant: Date | string) => (typeof instant === "string" ? new Date(instant) : instant);

/** The Sarajevo calendar day of an instant, `YYYY-MM-DD`. */
export function dayKeyOf(instant: Date | string): DayKey {
  return dayFormat.format(toDate(instant));
}

export function todayKey(now: Date = new Date()): DayKey {
  return dayKeyOf(now);
}

function localParts(ms: number): Record<string, number> {
  const parts: Record<string, number> = {};
  for (const p of partsFormat.formatToParts(new Date(ms))) {
    if (p.type !== "literal") parts[p.type] = Number(p.value);
  }
  return parts;
}

/** How far Sarajevo wall-clock time is ahead of UTC at this instant, in ms. */
function offsetAt(ms: number): number {
  const p = localParts(ms);
  const wall = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return wall - Math.floor(ms / 1000) * 1000;
}

/** The instant of Sarajevo midnight at the start of the given day. */
function startOf(day: DayKey): Date {
  const [y, m, d] = day.split("-").map(Number);
  const wallMidnight = Date.UTC(y, m - 1, d);
  // Midnight never falls in a clock change here (they happen at 02:00 and 03:00),
  // so the offset read near midnight is the right one.
  const guess = wallMidnight - offsetAt(wallMidnight);
  return new Date(wallMidnight - offsetAt(guess));
}

/** The instant of a Sarajevo wall-clock time (`HH:MM`) on the given day. */
export function instantAt(day: DayKey, time: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const wall = Date.UTC(y, m - 1, d, hour, minute);
  const guess = wall - offsetAt(wall);
  return new Date(wall - offsetAt(guess));
}

/** Start (inclusive) and end (exclusive) of a Sarajevo day; 23 or 25 hours long on clock-change days. */
export function dayBounds(day: DayKey): { start: Date; end: Date } {
  const [y, m, d] = day.split("-").map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
  return { start: startOf(day), end: startOf(next) };
}

/** Sarajevo hour (0-23) of an instant. */
export function localHourOf(instant: Date | string): number {
  return localParts(toDate(instant).getTime()).hour;
}

/** Sarajevo wall-clock time of an instant, `HH:MM`. */
export function localTimeOf(instant: Date | string): string {
  const p = localParts(toDate(instant).getTime());
  return `${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
}

/** Before 11 breakfast, 11-16 lunch, 16-21 dinner, otherwise a snack. */
export function suggestMealTypeForHour(hour: number): MealType {
  if (hour < 11) return "dorucak";
  if (hour < 16) return "rucak";
  if (hour < 21) return "vecera";
  return "uzina";
}

export function suggestMealType(instant: Date | string = new Date()): MealType {
  return suggestMealTypeForHour(localHourOf(instant));
}

/** The key when the input is a real `YYYY-MM-DD` calendar day, otherwise null. */
export function parseDayKey(value: string | null | undefined): DayKey | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? value : null;
}

/** The calendar day `days` after (or before, when negative) the given one. */
export function addDays(day: DayKey, days: number): DayKey {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

const WEEKDAYS = ["nedjelja", "ponedjeljak", "utorak", "srijeda", "četvrtak", "petak", "subota"];
const MONTHS = ["januar", "februar", "mart", "april", "maj", "juni", "juli", "august", "septembar", "oktobar", "novembar", "decembar"];

/** "Danas", "Jučer", otherwise e.g. "srijeda, 2. decembar", with the year when it is not this year's. */
export function dayLabel(day: DayKey, today: DayKey): string {
  if (day === today) return "Danas";
  if (day === addDays(today, -1)) return "Jučer";
  const [y, m, d] = day.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const year = day.slice(0, 4) === today.slice(0, 4) ? "" : ` ${y}.`;
  return `${weekday}, ${d}. ${MONTHS[m - 1]}${year}`;
}

/** Where a day is shown: the home screen for today, its own page otherwise. */
export function dayPath(day: DayKey, today: DayKey): string {
  return day === today ? "/" : `/dan/${day}`;
}
