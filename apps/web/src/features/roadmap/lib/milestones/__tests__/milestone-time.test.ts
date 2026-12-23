import { afterEach, describe, expect, it, vi } from "vitest";
import {
  dueText,
  groupMilestones,
  horizonOf,
  milestonesSentence,
} from "@/features/roadmap/lib/milestones/milestone-time";
import { makeMilestone } from "@/features/roadmap/lib/testing/board-fixtures";
import { READER_ZONES } from "@/testing/time-zones";

const NOW = new Date(2026, 11, 22, 15).getTime();
const day = (offset: number) => Date.UTC(2026, 11, 22 + offset);

afterEach(() => vi.unstubAllEnvs());

describe.each(READER_ZONES)("for a reader in %s", (zone) => {
  const at = (hour: number) => {
    vi.stubEnv("TZ", zone);
    return new Date(2026, 11, 22, hour, 30).getTime();
  };

  it("something planned for today is not late until the day has passed", () => {
    for (const hour of [0, 12, 23]) {
      expect(dueText(day(0), at(hour))).toEqual({
        isLate: false,
        text: "today",
      });
      expect(dueText(day(1), at(hour)).text).toBe("tomorrow");
      expect(dueText(day(-1), at(hour)).text).toBe("1 day late");
    }
  });

  it("names the day that was picked", () => {
    expect(
      milestonesSentence([makeMilestone("4.2", { targetDate: day(17) })], at(9))
    ).toBe("1 milestone is open. 4.2 is due in 17 days, on Jan 8.");
  });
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
    expect(horizonOf(makeMilestone("a", { timeHorizon: "future" }), NOW)).toBe(
      "later"
    );
    expect(
      horizonOf(
        makeMilestone("a", { targetDate: day(10), timeHorizon: "future" }),
        NOW
      )
    ).toBe("now");
    expect(horizonOf(makeMilestone("a", { targetDate: day(90) }), NOW)).toBe(
      "next"
    );
  });
});

it("groups by when, soonest first, and puts what shipped last", () => {
  const groups = groupMilestones(
    [
      makeMilestone("undated"),
      makeMilestone("old", { completedAt: 1, status: "completed" }),
      makeMilestone("recent", { completedAt: 2, status: "completed" }),
      makeMilestone("late", { targetDate: day(-3) }),
      makeMilestone("soon", { targetDate: day(5) }),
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

it("keeps the order of the team for one day picked on two clocks", () => {
  const HOUR = 3_600_000;
  const [group] = groupMilestones(
    [
      makeMilestone("second", { order: 1, targetDate: day(5) - 9 * HOUR }),
      makeMilestone("first", { order: 0, targetDate: day(5) + 5 * HOUR }),
    ],
    NOW
  );
  expect(group?.milestones.map(({ name }) => name)).toEqual([
    "first",
    "second",
  ]);
});

describe("the sentence under the title", () => {
  it("names the next date", () => {
    expect(
      milestonesSentence(
        [makeMilestone("4.2", { targetDate: day(17) }), makeMilestone("5")],
        NOW
      )
    ).toBe("2 milestones are open. 4.2 is due in 17 days, on Jan 8.");
  });

  it("says when one is late", () => {
    expect(
      milestonesSentence([makeMilestone("4.2", { targetDate: day(-2) })], NOW)
    ).toBe("1 milestone is open. 4.2 is 2 days late.");
  });

  it("explains itself when there is nothing open", () => {
    expect(milestonesSentence([])).toContain("Group requests");
  });
});
