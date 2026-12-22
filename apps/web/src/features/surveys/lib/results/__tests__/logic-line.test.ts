import { describe, expect, it } from "vitest";
import {
  aQuestion,
  aSurvey,
  questionId,
} from "@/features/surveys/__tests__/survey-fixture";
import {
  arrivalLine,
  audienceWord,
  departureLine,
} from "@/features/surveys/lib/results/logic-line";

const toStep = (id: string) => ({
  kind: "question" as const,
  questionId: questionId(id),
});
const toEnd = { endingId: "default", kind: "ending" as const };

const loyalty = aSurvey([
  aQuestion("score", {
    logic: [
      { id: "r1", operator: "less_than", target: toStep("why"), value: 7 },
      { id: "r2", operator: "greater_than", target: toStep("love"), value: 8 },
    ],
    next: toStep("better"),
    type: "nps",
  }),
  aQuestion("why", { next: toStep("contact") }),
  aQuestion("better", { next: toStep("contact") }),
  aQuestion("love", { next: toStep("contact") }),
  aQuestion("contact", { type: "boolean" }),
]);

describe("how people get to a step and where they go", () => {
  it("names the scores that lead to each follow-up", () => {
    expect(departureLine(loyalty, 0)).toBe(
      "Then goes to step 2, 3, or 4 by group"
    );
    expect(arrivalLine(loyalty, 1)).toBe("Shown when the score is 6 or less");
    expect(arrivalLine(loyalty, 2)).toBe("Shown when the score is 7 or 8");
    expect(arrivalLine(loyalty, 3)).toBe("Shown when the score is 9 or more");
  });

  it("says when a step gathers people from several paths", () => {
    expect(arrivalLine(loyalty, 4)).toBe("Reached from step 2, 3, or 4");
    expect(departureLine(loyalty, 1)).toBe("Then step 5");
  });

  it("names the group a follow-up is for", () => {
    expect(audienceWord(loyalty, 1)).toBe("detractors");
    expect(audienceWord(loyalty, 2)).toBe("passives");
    expect(audienceWord(loyalty, 3)).toBe("promoters");
    expect(audienceWord(loyalty, 4)).toBeNull();
  });

  it("stays quiet when a step simply follows the one before", () => {
    const plain = aSurvey([aQuestion("a"), aQuestion("b")]);

    expect(arrivalLine(plain, 0)).toBeNull();
    expect(arrivalLine(plain, 1)).toBeNull();
    expect(departureLine(plain, 0)).toBeNull();
    expect(departureLine(plain, 1)).toBeNull();
  });

  it("puts a yes or no answer in words, and says who is done early", () => {
    const survey = aSurvey([
      aQuestion("tried", {
        logic: [{ id: "r", operator: "equals", target: toEnd, value: false }],
        type: "boolean",
      }),
      aQuestion("useful"),
    ]);

    expect(arrivalLine(survey, 1)).toBe("Shown when step 1 is Yes");
    expect(departureLine(survey, 0)).toBe(
      "Then goes to step 2 or the end by answer"
    );
  });

  it("quotes the choice that opens a step", () => {
    const survey = aSurvey([
      aQuestion("use", {
        config: { choices: ["Planning", "Reviews", "Nothing yet"] },
        logic: [
          {
            id: "r",
            operator: "equals",
            target: toStep("blocked"),
            value: "Nothing yet",
          },
        ],
        next: toEnd,
        type: "single_choice",
      }),
      aQuestion("blocked"),
    ]);

    expect(arrivalLine(survey, 1)).toBe("Shown when step 1 is “Nothing yet”");
  });

  it("does not guess when the answers cannot be listed", () => {
    const survey = aSurvey([
      aQuestion("comment", {
        logic: [{ id: "r", operator: "answered", target: toStep("contact") }],
        next: toEnd,
      }),
      aQuestion("contact"),
    ]);

    expect(arrivalLine(survey, 1)).toBe("Shown for some answers to step 1");
  });
});
