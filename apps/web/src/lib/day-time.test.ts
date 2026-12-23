import { expect, it } from "vitest";
import { dayTimeOf, momentOf } from "@/lib/day-time";

const MORNING = new Date(2027, 0, 8, 9, 30).getTime();
const DAY = new Date(2027, 0, 8).getTime();

it("takes a moment apart and puts it together again", () => {
  expect(dayTimeOf(MORNING)).toEqual({ day: DAY, time: "09:30" });
  expect(momentOf({ day: DAY, time: "09:30" })).toBe(MORNING);
});

it("is no moment until there is a day and a whole time", () => {
  expect(momentOf({ day: null, time: "09:30" })).toBeNull();
  expect(momentOf({ day: DAY, time: "" })).toBeNull();
  expect(momentOf({ day: DAY, time: "9" })).toBeNull();
});
