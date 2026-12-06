import { describe, expect, it } from "vitest";
import { statusDisplay } from "@/features/surveys/lib/survey-status";

const NOW = new Date(2030, 5, 15, 12, 0).getTime();
const DAY = 86_400_000;

describe("statusDisplay", () => {
  it("calls an active survey Scheduled before it opens and Ended after it closes", () => {
    expect(
      statusDisplay({ startsAt: NOW + DAY, status: "active" }, NOW)
    ).toMatchObject({ label: "Scheduled" });
    expect(
      statusDisplay({ endsAt: NOW - DAY, status: "active" }, NOW)
    ).toMatchObject({ label: "Ended" });
    expect(
      statusDisplay(
        { endsAt: NOW + DAY, startsAt: NOW - DAY, status: "active" },
        NOW
      )
    ).toStrictEqual({ color: "green", label: "Active" });
  });

  it("keeps the stored status when it already stops the survey", () => {
    expect(
      statusDisplay({ endsAt: NOW - DAY, status: "paused" }, NOW)
    ).toStrictEqual({ color: "yellow", label: "Paused" });
  });
});
