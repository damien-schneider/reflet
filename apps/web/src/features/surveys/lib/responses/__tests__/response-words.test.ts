import { describe, expect, it } from "vitest";
import {
  aQuestion,
  questionId,
} from "@/features/surveys/__tests__/survey-fixture";
import {
  answerWords,
  noAnswerWords,
  outcomeWords,
  respondentName,
  responseLine,
  safePageHref,
} from "@/features/surveys/lib/responses/response-words";

describe("respondentName", () => {
  it.each([
    [{ email: "ada@example.com", identified: true, name: "Ada" }, "Ada"],
    [
      { email: "ada@example.com", identified: true, name: " " },
      "ada@example.com",
    ],
    [{ id: "user_12", identified: true }, "user_12"],
    [{ id: "abc123def456", identified: false }, "Anonymous · abc123"],
    [{ identified: false }, "Anonymous"],
  ])("says who %o is", (respondent, words) => {
    expect(respondentName(respondent)).toBe(words);
  });
});

describe("answerWords", () => {
  it("puts a score next to the top of its scale", () => {
    expect(answerWords({ type: "nps", value: 9 })).toBe("9 of 10");
    expect(
      answerWords({
        config: { maxValue: 7, minValue: 1 },
        type: "rating",
        value: 4,
      })
    ).toBe("4 of 7");
  });

  it("says yes, no and every pick in words", () => {
    expect(answerWords({ type: "boolean", value: false })).toBe("No");
    expect(
      answerWords({ type: "multiple_choice", value: ["Price", "Speed"] })
    ).toBe("Price, Speed");
  });
});

describe("noAnswerWords", () => {
  it("does not ask for an answer to something that is only read", () => {
    expect(
      noAnswerWords({ outcome: "answering", questionType: "statement" })
    ).toBe("Has not gone on from here yet");
    expect(noAnswerWords({ outcome: "answering", questionType: "text" })).toBe(
      "Has not answered this yet"
    );
    expect(
      noAnswerWords({ outcome: "passed", questionType: "statement" })
    ).toBe("Read this and went on");
  });
});

describe("responseLine", () => {
  const score = aQuestion("score", { type: "nps" });
  const reason = aQuestion("reason");

  it("keeps the order of the questions, not the order they were stored in", () => {
    const line = responseLine(
      {
        answers: [
          {
            questionId: reason._id,
            questionTitle: "Why?",
            questionType: "text",
            value: "Fast",
          },
          {
            questionId: score._id,
            questionTitle: "How likely?",
            questionType: "nps",
            value: 9,
          },
          {
            questionId: questionId("deleted"),
            questionTitle: "Gone",
            questionType: "text",
            value: "Still here",
          },
        ],
        status: "completed",
      },
      [score, reason]
    );
    expect(line).toEqual({
      isAnswer: true,
      text: "9 of 10 · Fast · Still here",
    });
  });

  it("does not call a missing answer an answer", () => {
    expect(responseLine({ answers: [], status: "abandoned" }, [])).toEqual({
      isAnswer: false,
      text: "Left before the first answer",
    });
  });
});

describe("outcomeWords", () => {
  it("adds the time it took only to a finished response", () => {
    expect(outcomeWords({ durationMs: 41_000, status: "completed" })).toBe(
      "Finished in 41s"
    );
    expect(outcomeWords({ durationMs: null, status: "abandoned" })).toBe(
      "Left partway"
    );
  });
});

describe("safePageHref", () => {
  it("only links to addresses a browser opens as a page", () => {
    expect(safePageHref("https://acme.com/reports")).toBe(
      "https://acme.com/reports"
    );
    expect(safePageHref("javascript:alert(1)")).toBeNull();
    expect(safePageHref("/reports")).toBeNull();
  });
});
