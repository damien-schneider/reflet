import type { SurveyQuestion } from "@reflet/survey-core";
import { describe, expect, it } from "vitest";
import {
  answerByKey,
  toggledChoice,
} from "@/features/surveys/lib/respond/answer-keys";

const question = (
  type: SurveyQuestion["type"],
  config?: SurveyQuestion["config"]
): SurveyQuestion => ({
  _id: "q",
  config,
  order: 0,
  required: true,
  title: "Question",
  type,
});

describe("answerByKey", () => {
  it("reads 1 then 0 as ten on a scale that goes that far", () => {
    const nps = question("nps");
    expect(answerByKey("1", nps, undefined)).toBe(1);
    expect(answerByKey("0", nps, 1)).toBe(10);
    expect(answerByKey("7", nps, 1)).toBe(7);
  });

  it("stays inside a rating's own range", () => {
    const rating = question("rating", { maxValue: 5, minValue: 1 });
    expect(answerByKey("5", rating, undefined)).toBe(5);
    expect(answerByKey("6", rating, undefined)).toBeNull();
    expect(answerByKey("0", rating, 1)).toBeNull();
  });

  it("answers yes or no in either case", () => {
    const yesNo = question("boolean");
    expect(answerByKey("Y", yesNo, undefined)).toBe(true);
    expect(answerByKey("n", yesNo, undefined)).toBe(false);
    expect(answerByKey("x", yesNo, undefined)).toBeNull();
  });

  it("picks the numbered choice, and only one that exists", () => {
    const single = question("single_choice", { choices: ["Plan", "Share"] });
    expect(answerByKey("2", single, undefined)).toBe("Share");
    expect(answerByKey("3", single, undefined)).toBeNull();
  });

  it("adds to and takes from a multiple choice", () => {
    const multiple = question("multiple_choice", { choices: ["A", "B", "C"] });
    expect(answerByKey("1", multiple, ["C"])).toEqual(["A", "C"]);
    expect(answerByKey("3", multiple, ["A", "C"])).toEqual(["A"]);
  });

  it("means nothing in a text or a statement", () => {
    expect(answerByKey("1", question("text"), undefined)).toBeNull();
    expect(answerByKey("1", question("statement"), undefined)).toBeNull();
  });
});

describe("toggledChoice", () => {
  it("keeps the team's order and a typed answer at the end", () => {
    expect(toggledChoice(["A", "B"], ["B", "My own"], "A")).toEqual([
      "A",
      "B",
      "My own",
    ]);
  });
});
