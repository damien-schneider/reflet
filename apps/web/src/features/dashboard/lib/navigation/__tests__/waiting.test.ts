import { describe, expect, it } from "vitest";
import type {
  ServiceStatus,
  WaitingSummary,
} from "@/features/dashboard/lib/navigation/waiting";
import { sectionSignals } from "@/features/dashboard/lib/navigation/waiting";

const NOTHING: WaitingSummary = {
  changelog: { drafts: 0, scheduled: 0 },
  feedback: { firstAnswer: 0, pendingReview: 0 },
  inbox: { waiting: 0 },
  roadmap: { inReview: 0 },
  surveys: { responsesThisWeek: 0 },
};

const signalsWith = (change: Partial<WaitingSummary>) =>
  sectionSignals({ ...NOTHING, ...change }, null);

describe("what waits in a section", () => {
  it("is nothing while it loads and when all is answered", () => {
    expect(sectionSignals(undefined, undefined)).toEqual({});
    expect(Object.values(signalsWith({})).filter(Boolean)).toEqual([]);
  });

  it("puts a dot where somebody waits for you", () => {
    const signals = signalsWith({
      changelog: { drafts: 1, scheduled: 2 },
      feedback: { firstAnswer: 2, pendingReview: 1 },
      inbox: { waiting: 3 },
    });
    expect(signals.inbox).toEqual({
      count: "3",
      detail: "3 waiting",
      tone: "waiting",
    });
    expect(signals.feedback).toEqual({
      count: "3",
      detail: "1 to review, 2 without an answer",
      tone: "waiting",
    });
    expect(signals.changelog).toMatchObject({
      detail: "1 draft",
      tone: "waiting",
    });
  });

  it("only tells the number where nobody waits", () => {
    const signals = signalsWith({
      changelog: { drafts: 0, scheduled: 1 },
      roadmap: { inReview: 3 },
      surveys: { responsesThisWeek: 1 },
    });
    expect(signals.roadmap).toEqual({ detail: "3 in review" });
    expect(signals.changelog).toEqual({ detail: "1 scheduled" });
    expect(signals.surveys).toEqual({ detail: "1 answer this week" });
  });

  it("stops counting where the server does", () => {
    expect(signalsWith({ inbox: { waiting: 100 } }).inbox?.detail).toBe(
      "99+ waiting"
    );
  });

  it("keeps the inbox from members", () => {
    expect(signalsWith({ inbox: null }).inbox).toBeUndefined();
  });
});

describe("the status of the service", () => {
  const signalFor = (change: Partial<ServiceStatus>) =>
    sectionSignals(null, {
      affectedMonitors: [],
      level: "operational",
      openIncidents: 0,
      trouble: null,
      worstSeverity: null,
      ...change,
    }).status;

  it.each([
    [{}, "All systems up", "live"],
    [
      { affectedMonitors: ["API"], level: "degraded", trouble: "slow" },
      "API is slow",
      "slow",
    ],
    [
      { affectedMonitors: ["API"], level: "degraded", trouble: "failing" },
      "API is having trouble",
      "slow",
    ],
    [
      {
        affectedMonitors: ["API", "Site"],
        level: "major_outage",
        trouble: "down",
      },
      "API and Site are down",
      "down",
    ],
    [{ level: "maintenance" }, "Maintenance in progress", "slow"],
    [{ level: "no_monitors" }, "Not set up", undefined],
  ] satisfies [Partial<ServiceStatus>, string, string | undefined][])(
    "%o reads as a sentence",
    (change, detail, tone) => {
      expect(signalFor(change)?.detail).toBe(detail);
      expect(signalFor(change)?.tone).toBe(tone);
    }
  );

  it("never says all is well while an incident is open", () => {
    expect(
      signalFor({ level: "degraded", openIncidents: 1, worstSeverity: "minor" })
    ).toEqual({ detail: "1 open incident", tone: "slow" });
    expect(
      signalFor({
        level: "major_outage",
        openIncidents: 2,
        worstSeverity: "critical",
      })
    ).toEqual({ detail: "2 open incidents", tone: "down" });
  });
});
