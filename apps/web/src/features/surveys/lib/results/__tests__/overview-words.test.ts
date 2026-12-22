import { describe, expect, it } from "vitest";
import {
  aQuestion,
  aStat,
  aSurvey,
  someAnalytics,
} from "@/features/surveys/__tests__/survey-fixture";
import {
  formatTimeTaken,
  weekChange,
} from "@/features/surveys/lib/results/numbers";
import {
  insightOf,
  leftSentence,
  responsesSentence,
  sparkDays,
} from "@/features/surveys/lib/results/overview-words";
import {
  blocksOf,
  peoplePerBlock,
  unitWords,
} from "@/features/surveys/lib/results/unit-scale";

const NOW = new Date(2026, 11, 14, 12).getTime();
const NOV_15 = new Date(2026, 10, 15, 12).getTime();

const { questions } = aSurvey([aQuestion("a"), aQuestion("b")]);
const [first, second] = questions;
const stats =
  first && second
    ? [
        aStat(first, { answered: 50, left: 7 }),
        aStat(second, { answered: 46, left: 4 }),
      ]
    : [];

describe("what the results say in words", () => {
  it("dates the first response only when all of them are shown", () => {
    const analytics = someAnalytics({
      firstResponseAt: NOV_15,
      totalResponses: 57,
    });

    expect(responsesSentence(analytics, NOW)).toBe(
      "57 responses since November 15."
    );
    expect(responsesSentence({ ...analytics, period: "30d" }, NOW)).toBe(
      "57 responses in the last 30 days."
    );
    expect(
      responsesSentence({ ...analytics, period: "7d", totalResponses: 0 }, NOW)
    ).toBe("No responses in the last 7 days.");
    expect(responsesSentence(someAnalytics(), NOW)).toBe("No responses yet.");
  });

  it("marks a capped total as at least that many", () => {
    const analytics = someAnalytics({
      isTotalCapped: true,
      totalResponses: 10_000,
    });

    expect(responsesSentence(analytics, NOW)).toBe("10,000+ responses so far.");
  });

  it("points at the step that loses the most people", () => {
    const analytics = someAnalytics({
      abandonedResponses: 11,
      questionStats: stats,
      totalResponses: 57,
    });

    expect(insightOf(analytics)?.text).toBe(
      "Step 1 loses the most people. 7 of the 57 who saw it stopped there, 12%."
    );
    expect(leftSentence(analytics)).toBe(
      "11 left partway. 7 of them at step 1."
    );
  });

  it("does not repeat the count when everyone left at the same step", () => {
    const analytics = someAnalytics({
      abandonedResponses: 7,
      questionStats: stats.slice(0, 1),
      totalResponses: 57,
    });

    expect(leftSentence(analytics)).toBe("7 left partway, all at step 1.");
    expect(leftSentence({ ...analytics, abandonedResponses: 1 })).toBe(
      "1 left partway."
    );
  });

  it("draws no conclusion from a handful of responses", () => {
    expect(
      insightOf(someAnalytics({ questionStats: stats, totalResponses: 19 }))
    ).toBeNull();
    expect(leftSentence(someAnalytics())).toBeNull();
  });

  it("compares weeks only when the earlier one is big enough", () => {
    expect(weekChange({ last7Days: 13, previous7Days: 11 })).toBe(18);
    expect(weekChange({ last7Days: 13, previous7Days: 4 })).toBeNull();
    expect(weekChange(null)).toBeNull();
  });

  it("writes durations the short way", () => {
    expect(formatTimeTaken(41_000)).toBe("41s");
    expect(formatTimeTaken(72_000)).toBe("1m 12s");
    expect(formatTimeTaken(3_600_000)).toBe("1h");
  });

  it("marks the last seven days", () => {
    const days = Array.from({ length: 9 }, (_, day) => ({
      completed: 0,
      date: `2026-12-0${day + 1}`,
      started: day,
    }));

    expect(sparkDays(days).filter((day) => day.isRecent)).toHaveLength(7);
  });
});

describe("how many people one block stands for", () => {
  it("is one person until a column would get too tall", () => {
    expect(peoplePerBlock(20)).toBe(1);
    expect(unitWords(1)).toBeNull();
    expect(peoplePerBlock(70)).toBe(5);
    expect(unitWords(5)).toBe("Each block is 5 people.");
  });

  it("never lets one answer vanish", () => {
    expect(blocksOf(1, 50)).toBe(1);
    expect(blocksOf(0, 50)).toBe(0);
  });
});
