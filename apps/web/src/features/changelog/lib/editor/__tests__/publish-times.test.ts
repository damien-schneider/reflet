import { afterEach, describe, expect, it, vi } from "vitest";
import {
  combineDayAndTime,
  suggestedTimes,
  timesElsewhere,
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

describe("combineDayAndTime", () => {
  it("needs both", () => {
    expect(combineDayAndTime(new Date(2026, 0, 8), "09:30")).toBe(
      new Date(2026, 0, 8, 9, 30).getTime()
    );
    expect(combineDayAndTime(undefined, "09:30")).toBeUndefined();
    expect(combineDayAndTime(new Date(2026, 0, 8), "")).toBeUndefined();
  });
});

describe("timesElsewhere", () => {
  it("tells the time in the other cities, and the day when it differs", () => {
    vi.stubEnv("TZ", "Europe/Paris");
    expect(timesElsewhere(Date.UTC(2026, 0, 7, 15))).toEqual([
      { city: "San Francisco", time: "Wed 7:00 AM" },
      { city: "New York", time: "Wed 10:00 AM" },
      { city: "London", time: "Wed 3:00 PM" },
      { city: "Tokyo", time: "Thu 12:00 AM" },
    ]);
  });
});
