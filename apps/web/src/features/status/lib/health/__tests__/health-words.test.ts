import { describe, expect, it } from "vitest";
import { aMonitor } from "@/features/status/__tests__/monitor-fixture";
import {
  cappedWords,
  healthSummary,
  healthTitle,
  intervalWords,
  monitorNow,
  monitorStateWords,
} from "@/features/status/lib/health/health-words";

const FOLLOWERS = { count: 128, isCapped: false };

describe("healthTitle", () => {
  it("answers in one sentence", () => {
    const api = aMonitor({ id: "a", name: "API" });
    const web = aMonitor({ id: "b", name: "Website" });
    const title = (monitors = [api, web], openIncidents = 0) =>
      healthTitle({ monitors, openIncidents, overallStatus: "operational" });

    expect(title()).toBe("All systems operational");
    expect(title([api, web], 1)).toBe("An incident is still open");
    expect(title([{ ...api, status: "major_outage" }, web])).toBe(
      "API is down"
    );
    expect(
      title([
        { ...api, status: "major_outage" },
        { ...web, status: "major_outage" },
      ])
    ).toBe("Every monitor is down");
    expect(title([])).toBe("No monitors yet");
  });

  it("tells a slow answer from a failure that is not confirmed yet", () => {
    const slow = aMonitor({ status: "degraded" });
    const failing = aMonitor({ consecutiveFailures: 1, status: "degraded" });
    const title = (monitor: typeof slow) =>
      healthTitle({
        monitors: [monitor, aMonitor({ id: "b" })],
        openIncidents: 0,
        overallStatus: "degraded",
      });

    expect(title(slow)).toBe("API is slow");
    expect(title(failing)).toBe("API is having trouble");
    expect([monitorNow(slow), monitorNow(failing)]).toEqual(["slow", "down"]);
  });

  it("lets a maintenance window explain an outage, and ignores paused monitors", () => {
    const down = aMonitor({ status: "major_outage" });
    expect(
      healthTitle({
        monitors: [down],
        openIncidents: 0,
        overallStatus: "maintenance",
      })
    ).toBe("Scheduled maintenance in progress");
    expect(
      healthTitle({
        monitors: [aMonitor({ status: "paused" })],
        openIncidents: 0,
        overallStatus: "no_monitors",
      })
    ).toBe("Every monitor is paused");
  });

  it("claims nothing before the first check", () => {
    const fresh = aMonitor({ lastCheckedAt: undefined });
    expect(
      healthTitle({
        monitors: [fresh],
        openIncidents: 0,
        overallStatus: "operational",
      })
    ).toBe("Waiting for the first check");
    expect(monitorNow(fresh)).toBe("none");
    expect(monitorStateWords(fresh)).toBe("Waiting for the first check");
  });
});

describe("healthSummary", () => {
  it("says how often checks really run and who is listening", () => {
    expect(
      healthSummary({
        followers: FOLLOWERS,
        isPublic: true,
        monitors: [
          aMonitor(),
          aMonitor({ checkIntervalMinutes: 1, id: "b" }),
          aMonitor({ id: "c", status: "paused" }),
        ],
      })
    ).toBe(
      "2 monitors, checked every 1 to 5 minutes, 1 paused. 128 people follow the public page."
    );
  });

  it("does not talk about a public page that nobody can open", () => {
    expect(
      healthSummary({
        followers: FOLLOWERS,
        isPublic: false,
        monitors: [aMonitor()],
      })
    ).toContain("Your workspace is private");
  });
});

describe("words for numbers", () => {
  it("reads like a sentence", () => {
    expect(intervalWords([1])).toBe("every minute");
    expect(intervalWords([5, 5])).toBe("every 5 minutes");
    expect(intervalWords([60])).toBe("every hour");
    expect(cappedWords({ count: 5000, isCapped: true })).toBe("5,000+");
  });
});
