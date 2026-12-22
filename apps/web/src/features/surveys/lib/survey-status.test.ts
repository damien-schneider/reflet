import { describe, expect, it } from "vitest";
import {
  statusChangeMessage,
  statusDisplay,
} from "@/features/surveys/lib/survey-status";

const NOW = new Date(2026, 9, 4, 12).getTime();
const HOUR = 60 * 60 * 1000;

describe("statusDisplay", () => {
  it("only calls a survey live while people can see it", () => {
    expect(
      statusDisplay({ startsAt: NOW + HOUR, status: "active" }, NOW)
    ).toMatchObject({ label: "Scheduled", tone: "waiting" });
    expect(
      statusDisplay({ endsAt: NOW - HOUR, status: "active" }, NOW)
    ).toMatchObject({ label: "Ended", tone: "over" });
    expect(
      statusDisplay({ endsAt: NOW + HOUR, status: "active" }, NOW)
    ).toMatchObject({ label: "Live", tone: "active" });
  });

  it("keeps the schedule out of a survey that is not published", () => {
    expect(
      statusDisplay({ startsAt: NOW + HOUR, status: "draft" }, NOW)
    ).toMatchObject({ label: "Draft", line: "Nobody sees it yet." });
    expect(
      statusDisplay({ endsAt: NOW - HOUR, status: "paused" }, NOW)
    ).toMatchObject({ label: "Paused", tone: "paused" });
  });

  it("names the survey in the toast, so a list of them stays clear", () => {
    expect(statusChangeMessage("Loyalty", "paused")).toBe(
      "“Loyalty” is paused"
    );
  });
});
