import { describe, expect, it } from "vitest";
import type { BoardMilestone } from "@/features/roadmap/lib/board";
import {
  dueText,
  fromDateField,
  groupMilestones,
  horizonOf,
  milestonesSentence,
  toDateField,
} from "@/features/roadmap/lib/milestones/milestone-time";
import { makeStage } from "@/features/roadmap/lib/testing/board-fixtures";
import { toId } from "@/lib/convex-helpers";

const NOW = new Date(2026, 11, 22, 15).getTime();
const day = (offset: number) => new Date(2026, 11, 22 + offset).getTime();

const { organizationId } = makeStage("any", "open");

const milestone = (
  name: string,
  changes: Partial<BoardMilestone> = {}
): BoardMilestone => ({
  _creationTime: 0,
  _id: toId("milestones", name),
  color: "gray",
  createdAt: 0,
  feedbackPreview: [],
  isPublic: true,
  name,
  order: 0,
  organizationId,
  progress: { completed: 0, inProgress: 0, percentage: 0, total: 0 },
  status: "active",
  timeHorizon: "now",
  updatedAt: 0,
  ...changes,
});

describe("dueText", () => {
  it("counts the days like a person does", () => {
    expect(dueText(day(0), NOW)).toEqual({ isLate: false, text: "today" });
    expect(dueText(day(1), NOW).text).toBe("tomorrow");
    expect(dueText(day(17), NOW).text).toBe("in 17 days");
    expect(dueText(day(122), NOW).text).toBe("in 4 months");
  });

  it("says how late it is", () => {
    expect(dueText(day(-1), NOW)).toEqual({ isLate: true, text: "1 day late" });
    expect(dueText(day(-3), NOW).text).toBe("3 days late");
  });
});

describe("horizonOf", () => {
  it("believes the date before the group somebody picked", () => {
    expect(horizonOf(milestone("a", { timeHorizon: "future" }), NOW)).toBe(
      "later"
    );
    expect(
      horizonOf(
        milestone("a", { targetDate: day(10), timeHorizon: "future" }),
        NOW
      )
    ).toBe("now");
    expect(horizonOf(milestone("a", { targetDate: day(90) }), NOW)).toBe(
      "next"
    );
  });
});

it("groups by when, soonest first, and puts what shipped last", () => {
  const groups = groupMilestones(
    [
      milestone("undated"),
      milestone("old", { completedAt: 1, status: "completed" }),
      milestone("recent", { completedAt: 2, status: "completed" }),
      milestone("late", { targetDate: day(-3) }),
      milestone("soon", { targetDate: day(5) }),
    ],
    NOW
  );

  expect(
    groups.map(({ id, milestones }) => [id, ...milestones.map((m) => m.name)])
  ).toEqual([
    ["now", "late", "soon", "undated"],
    ["shipped", "recent", "old"],
  ]);
});

describe("the sentence under the title", () => {
  it("names the next date", () => {
    expect(
      milestonesSentence(
        [milestone("4.2", { targetDate: day(17) }), milestone("5")],
        NOW
      )
    ).toBe("2 milestones are open. 4.2 is due in 17 days, on Jan 8.");
  });

  it("says when one is late", () => {
    expect(
      milestonesSentence([milestone("4.2", { targetDate: day(-2) })], NOW)
    ).toBe("1 milestone is open. 4.2 is 2 days late.");
  });

  it("explains itself when there is nothing open", () => {
    expect(milestonesSentence([])).toContain("Group requests");
  });
});

it("reads and writes a date field in local time", () => {
  expect(fromDateField("2027-01-08")).toBe(new Date(2027, 0, 8).getTime());
  expect(toDateField(new Date(2027, 0, 8).getTime())).toBe("2027-01-08");
  expect(fromDateField("")).toBeUndefined();
  expect(toDateField(undefined)).toBe("");
});
