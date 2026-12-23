import { afterEach, describe, expect, test, vi } from "vitest";
import {
  dateOfDay,
  dayOfDate,
  daysFromToday,
  plannedDayLabel,
  storedDay,
} from "../calendar_day";
import { DAY_MS, HOUR_MS } from "../utc_time";

const ZONES = [
  "America/Los_Angeles",
  "America/New_York",
  "Europe/Paris",
  "Asia/Kolkata",
  "Asia/Tokyo",
  "Pacific/Auckland",
  "Pacific/Pago_Pago",
  "Pacific/Kiritimati",
];

const JANUARY_8 = Date.UTC(2027, 0, 8);

afterEach(() => {
  vi.unstubAllEnvs();
});

test("the clock of the tests follows the zone they ask for", () => {
  vi.stubEnv("TZ", "Asia/Tokyo");
  expect(new Date(2027, 0, 8).toISOString()).toBe("2027-01-07T15:00:00.000Z");
  vi.stubEnv("TZ", "America/New_York");
  expect(new Date(2027, 0, 8).toISOString()).toBe("2027-01-08T05:00:00.000Z");
});

describe.each(ZONES)("in %s", (zone) => {
  test("a picked day is stored as its midnight in UTC, summer and winter", () => {
    vi.stubEnv("TZ", zone);
    expect(dayOfDate(new Date(2027, 0, 8))).toBe(JANUARY_8);
    expect(dayOfDate(new Date(2027, 0, 8, 23, 59))).toBe(JANUARY_8);
    expect(dayOfDate(new Date(2027, 6, 8))).toBe(Date.UTC(2027, 6, 8));
  });

  test("the calendar shows the stored day, whoever picked it", () => {
    vi.stubEnv("TZ", zone);
    expect(dateOfDay(JANUARY_8)).toEqual(new Date(2027, 0, 8));
    expect(plannedDayLabel(JANUARY_8, new Date(2026, 11, 22).getTime())).toBe(
      "Jan 8"
    );
  });

  test("today is the reader’s own day, from its first to its last minute", () => {
    vi.stubEnv("TZ", zone);
    const at = (day: number, hour: number, minute = 0) =>
      new Date(2027, 0, day, hour, minute).getTime();
    expect(daysFromToday(JANUARY_8, at(7, 23, 59))).toBe(1);
    expect(daysFromToday(JANUARY_8, at(8, 0))).toBe(0);
    expect(daysFromToday(JANUARY_8, at(8, 23, 59))).toBe(0);
    expect(daysFromToday(JANUARY_8, at(9, 0))).toBe(-1);
  });

  test("days are counted whole over a change of the clocks", () => {
    vi.stubEnv("TZ", zone);
    const now = new Date(2027, 1, 20, 12).getTime();
    expect(daysFromToday(Date.UTC(2027, 4, 1), now)).toBe(70);
  });
});

test("a day stored as the midnight of a clock from UTC-11 to UTC+12 is read as that day", () => {
  for (let offset = -11; offset <= 12; offset += 0.5) {
    expect(storedDay(JANUARY_8 - offset * HOUR_MS)).toBe(JANUARY_8);
  }
  expect(storedDay(JANUARY_8 + DAY_MS)).toBe(JANUARY_8 + DAY_MS);
});

test("the year is named only when it could be mistaken for another", () => {
  const at = (year: number, month: number, day: number) =>
    new Date(year, month, day).getTime();
  expect(plannedDayLabel(JANUARY_8, at(2027, 2, 1))).toBe("Jan 8");
  expect(plannedDayLabel(JANUARY_8, at(2026, 5, 1))).toBe("Jan 8, 2027");
  expect(plannedDayLabel(JANUARY_8, at(2027, 11, 1))).toBe("Jan 8, 2027");
});
