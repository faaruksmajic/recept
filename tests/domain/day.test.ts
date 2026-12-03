import { describe, expect, it } from "vitest";
import { dayBounds, dayKeyOf, instantAt, localTimeOf, parseDayKey, suggestMealType, suggestMealTypeForHour, todayKey } from "@/domain/day";

describe("dayKeyOf", () => {
  it("puts 00:30 in Sarajevo on the new day although UTC is still on the previous one", () => {
    // 2026-12-03 23:30 UTC is 2026-12-04 00:30 in Sarajevo (UTC+1 in winter).
    expect(dayKeyOf("2026-12-03T23:30:00Z")).toBe("2026-12-04");
  });

  it("keeps 23:30 in Sarajevo on the same day", () => {
    // 2026-12-03 22:30 UTC is 23:30 in Sarajevo.
    expect(dayKeyOf(new Date("2026-12-03T22:30:00Z"))).toBe("2026-12-03");
  });

  it("uses summer time after the clocks move forward on 2026-03-29", () => {
    // 00:30 local, still winter time (UTC+1).
    expect(dayKeyOf("2026-03-28T23:30:00Z")).toBe("2026-03-29");
    // 23:30 local, summer time (UTC+2): a fixed UTC+1 offset would say 22:30 and still the 29th,
    // so check the first minutes after the next midnight instead.
    expect(dayKeyOf("2026-03-29T21:30:00Z")).toBe("2026-03-29");
    expect(dayKeyOf("2026-03-29T22:30:00Z")).toBe("2026-03-30");
  });

  it("uses winter time after the clocks move back on 2026-10-25", () => {
    // 00:30 local on the 25th is still summer time (UTC+2), so UTC shows 22:30 on the 24th.
    expect(dayKeyOf("2026-10-24T22:30:00Z")).toBe("2026-10-25");
    // 23:30 local on the 25th is winter time (UTC+1).
    expect(dayKeyOf("2026-10-25T22:30:00Z")).toBe("2026-10-25");
    expect(dayKeyOf("2026-10-25T23:30:00Z")).toBe("2026-10-26");
  });

  it("gives today's key in Sarajevo", () => {
    expect(todayKey(new Date("2026-12-03T23:10:00Z"))).toBe("2026-12-04");
  });
});

describe("dayBounds", () => {
  it("starts and ends a day at Sarajevo midnight", () => {
    const { start, end } = dayBounds("2026-12-04");
    expect(start.toISOString()).toBe("2026-12-03T23:00:00.000Z");
    expect(end.toISOString()).toBe("2026-12-04T23:00:00.000Z");
  });

  it("gives the spring transition day 23 hours and the autumn one 25", () => {
    const spring = dayBounds("2026-03-29");
    expect(spring.start.toISOString()).toBe("2026-03-28T23:00:00.000Z");
    expect(spring.end.toISOString()).toBe("2026-03-29T22:00:00.000Z");
    const autumn = dayBounds("2026-10-25");
    expect(autumn.start.toISOString()).toBe("2026-10-24T22:00:00.000Z");
    expect(autumn.end.toISOString()).toBe("2026-10-25T23:00:00.000Z");
  });
});

describe("suggestMealType", () => {
  it("suggests breakfast at 9, lunch at 13, dinner at 19 and a snack at 23", () => {
    expect(suggestMealTypeForHour(9)).toBe("dorucak");
    expect(suggestMealTypeForHour(13)).toBe("rucak");
    expect(suggestMealTypeForHour(19)).toBe("vecera");
    expect(suggestMealTypeForHour(23)).toBe("uzina");
  });

  it("switches at 11, 16 and 21", () => {
    expect(suggestMealTypeForHour(10)).toBe("dorucak");
    expect(suggestMealTypeForHour(11)).toBe("rucak");
    expect(suggestMealTypeForHour(16)).toBe("vecera");
    expect(suggestMealTypeForHour(21)).toBe("uzina");
  });

  it("reads the hour in Sarajevo, not UTC", () => {
    // 09:30 UTC in summer is 11:30 in Sarajevo.
    expect(suggestMealType(new Date("2026-07-01T09:30:00Z"))).toBe("rucak");
  });
});

describe("parseDayKey", () => {
  it("accepts a real YYYY-MM-DD day", () => {
    expect(parseDayKey("2026-12-03")).toBe("2026-12-03");
    expect(parseDayKey("2028-02-29")).toBe("2028-02-29");
  });

  it("rejects anything else", () => {
    expect(parseDayKey("2026-02-30")).toBeNull();
    expect(parseDayKey("2026-1-3")).toBeNull();
    expect(parseDayKey("2026-12-03T00:00")).toBeNull();
    expect(parseDayKey(undefined)).toBeNull();
  });
});

describe("instantAt and localTimeOf", () => {
  it("reads a date and wall-clock time in Sarajevo, winter and summer", () => {
    expect(instantAt("2026-12-02", "13:00").toISOString()).toBe("2026-12-02T12:00:00.000Z");
    expect(instantAt("2026-07-15", "13:00").toISOString()).toBe("2026-07-15T11:00:00.000Z");
    expect(instantAt("2026-12-02", "00:15").toISOString()).toBe("2026-12-01T23:15:00.000Z");
  });

  it("gives the Sarajevo time of an instant as HH:MM", () => {
    expect(localTimeOf("2026-12-03T17:05:00Z")).toBe("18:05");
    expect(localTimeOf("2026-07-15T22:30:00Z")).toBe("00:30");
  });
});
