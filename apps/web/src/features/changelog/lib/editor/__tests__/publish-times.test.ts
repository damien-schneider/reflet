import { afterEach, describe, expect, it, vi } from "vitest";
import {
  suggestedTimes,
  timesElsewhere,
  upcoming,
} from "@/features/changelog/lib/editor/publish-times";

const at = (day: number, hour: number) =>
  new Date(2026, 0, day, hour).getTime();

/** A Wednesday. */
const NOW = at(7, 15);

const labelsOf = (...input: Parameters<typeof suggestedTimes>) =>
  suggestedTimes(...input).map(({ label }) => label);

afterEach(() => vi.unstubAllEnvs());

describe("suggestedTimes", () => {
  it("offers tomorrow and next Monday, in the morning", () => {
    expect(suggestedTimes(NOW).map((time) => time.at)).toEqual([
      at(8, 9),
      at(12, 9),
    ]);
    expect(labelsOf(NOW)).toEqual(["Tomorrow at 9:00 am", "Monday at 9:00 am"]);
  });

  it("offers Monday once when it is tomorrow", () => {
    expect(labelsOf(at(11, 15))).toEqual(["Tomorrow at 9:00 am"]);
  });

  it("puts the day of the milestone first, unless it passed", () => {
    const milestone = { name: "January", targetDate: at(20, 0) };
    expect(labelsOf(NOW, milestone)[0]).toContain("With January");
    expect(labelsOf(NOW, { ...milestone, targetDate: at(2, 0) })).toHaveLength(
      2
    );
  });
});

it("starts over once the day of a schedule passed", () => {
  expect(upcoming(at(8, 9), NOW)).toBe(at(8, 9));
  expect(upcoming(at(6, 9), NOW)).toBeUndefined();
  expect(upcoming(undefined, NOW)).toBeUndefined();
});

describe("timesElsewhere", () => {
  it("tells the time in the other cities, and the day when it differs", () => {
    vi.stubEnv("TZ", "Europe/Paris");
    expect(timesElsewhere(Date.UTC(2026, 0, 7, 15))).toEqual([
      { city: "San Francisco", time: "Wed 7:00 am" },
      { city: "New York", time: "Wed 10:00 am" },
      { city: "London", time: "Wed 3:00 pm" },
      { city: "Tokyo", time: "Thu 12:00 am" },
    ]);
  });
});
