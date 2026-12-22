import { describe, expect, it } from "vitest";
import {
  aQuestion,
  aStat,
  aSurvey,
  countsFrom,
} from "@/features/surveys/__tests__/survey-fixture";
import type {
  QuestionStat,
  ResultQuestion,
} from "@/features/surveys/lib/results/analytics-types";
import { stepSummary } from "@/features/surveys/lib/results/step-summary";

const summaryOf = (question: ResultQuestion, stat: Partial<QuestionStat>) =>
  stepSummary(aSurvey([question]), 0, {
    question,
    stat: aStat(question, stat),
  });

describe("the headline of a question", () => {
  it("explains a Net Promoter Score by its two groups", () => {
    const summary = summaryOf(aQuestion("q", { type: "nps" }), {
      answered: 50,
      distribution: countsFrom(0, [1, 0, 1, 1, 2, 2, 3, 7, 9, 10, 14]),
      left: 7,
    });

    expect(summary.kind).toBe("NPS · 0 to 10");
    expect(summary.figure).toBe("+28");
    expect(summary.caption).toBe(
      "48% promoters minus 20% detractors. The score runs from −100 to 100."
    );
    expect(summary.meta).toEqual(["50 answered · 7 left here"]);
  });

  it("waits for five answers before it shows a score", () => {
    const summary = summaryOf(aQuestion("q", { type: "nps" }), {
      answered: 2,
      distribution: countsFrom(0, [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1]),
    });

    expect(summary.figure).toBeNull();
    expect(summary.caption).toBe("2 answers so far. The score shows from 5.");
  });

  it("reads a star rating out loud", () => {
    const question = aQuestion("q", {
      config: { maxValue: 5, minValue: 1, ratingStyle: "star" },
      type: "rating",
    });
    const summary = summaryOf(question, {
      answered: 28,
      averageValue: 4.1,
      distribution: countsFrom(1, [1, 2, 3, 8, 14]),
      left: 1,
    });

    expect(summary.kind).toBe("Rating · stars, 1 to 5");
    expect(summary.figure).toBe("4.1");
    expect(summary.caption).toBe(
      "average out of 5. 22 of 28 gave 4 or 5 stars."
    );
  });

  it("gives a seven point scale its own range", () => {
    const question = aQuestion("q", {
      config: { maxValue: 7, minValue: 1 },
      type: "rating",
    });
    const summary = summaryOf(question, {
      answered: 26,
      averageValue: 5.5,
      distribution: countsFrom(1, [0, 1, 1, 3, 6, 8, 7]),
    });

    expect(summary.caption).toBe(
      "average from 1 to 7. 21 of 26 chose 5 or more."
    );
  });

  it("shows the faces people picked", () => {
    const question = aQuestion("q", {
      config: { maxValue: 5, minValue: 1, ratingStyle: "emoji" },
      type: "rating",
    });
    const summary = summaryOf(question, {
      answered: 41,
      averageValue: 4,
      distribution: countsFrom(1, [2, 3, 4, 15, 17]),
    });

    expect(summary.figure).toBe("78%");
    expect(summary.caption).toBe("picked 🙂 or 😄, 32 of 41. Average 4.0.");
  });

  it("counts choices as shares of the people who answered", () => {
    const question = aQuestion("q", {
      config: { allowOther: true, choices: ["Planning", "Reviews"] },
      type: "multiple_choice",
    });
    const summary = summaryOf(question, {
      answered: 27,
      distribution: [
        { count: 12, label: "Reviews" },
        { count: 19, label: "Planning" },
      ],
    });

    expect(summary.kind).toBe("Multiple choice · Other allowed");
    expect(summary.figure).toBe("70%");
    expect(summary.caption).toBe("picked “Planning”, the most picked answer");
  });

  it("says who wrote something, and who chose not to", () => {
    const question = aQuestion("q", { required: false, type: "text" });
    const summary = summaryOf(question, { answered: 7, left: 1, skipped: 2 });

    expect(summary.kind).toBe("Free text · optional");
    expect(summary.figure).toBe("7 of 10");
    expect(summary.caption).toBe("wrote something");
    expect(summary.meta).toEqual(["2 skipped · 1 left here"]);
  });

  it("does not call people who are still answering gone", () => {
    const question = aQuestion("q", { type: "boolean" });
    const summary = summaryOf(question, {
      answered: 47,
      distribution: [
        { count: 29, label: "Yes" },
        { count: 18, label: "No" },
      ],
      stillAnswering: 2,
    });

    expect(summary.figure).toBe("62%");
    expect(summary.caption).toBe("said yes, 29 of 47");
    expect(summary.meta).toEqual(["47 answered · 2 still answering"]);
  });

  it("claims nothing about a step nobody saw", () => {
    const summary = summaryOf(aQuestion("q", { type: "nps" }), {});

    expect(summary.figure).toBeNull();
    expect(summary.caption).toBe("Nobody has reached this step yet");
  });
});
