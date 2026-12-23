import { expect, it } from "vitest";
import { nearDayLabel } from "@/lib/moment-label";

it("names a day of a plan without a year, unless it is far away", () => {
  const january = new Date(2027, 0, 8, 9).getTime();
  const at = (year: number, month: number, day: number) =>
    new Date(year, month, day).getTime();

  expect(nearDayLabel(january, at(2026, 11, 22))).toBe("Jan 8");
  expect(nearDayLabel(january, at(2027, 2, 1))).toBe("Jan 8");
  expect(nearDayLabel(january, at(2026, 5, 1))).toBe("Jan 8, 2027");
});
