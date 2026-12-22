import { describe, expect, it } from "vitest";
import { daysLeftText, isGoneSoon } from "@/features/feedback/trash/days-left";

describe("the time left in the trash", () => {
  it("is counted in days", () => {
    expect([12, 1, 0].map(daysLeftText)).toEqual([
      "12 days left",
      "1 day left",
      "Gone today",
    ]);
  });

  it("stands out in the last three days", () => {
    expect([4, 3, 0].map(isGoneSoon)).toEqual([false, true, true]);
  });
});
