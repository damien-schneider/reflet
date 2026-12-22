import { describe, expect, it } from "vitest";
import type { WaitingSummary } from "@/features/dashboard/lib/navigation/waiting";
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
  it.each([
    ["operational", [], "All systems up", "live"],
    ["degraded", ["API"], "API is slow", "slow"],
    ["major_outage", ["API", "Site"], "API and Site are down", "down"],
    ["maintenance", [], "Maintenance in progress", "slow"],
    ["no_monitors", [], "Not set up", undefined],
  ] as const)("%s reads as a sentence", (level, monitors, detail, tone) => {
    const { status } = sectionSignals(null, {
      affectedMonitors: [...monitors],
      level,
    });
    expect(status?.detail).toBe(detail);
    expect(status?.tone).toBe(tone);
  });
});
