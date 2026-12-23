import { describe, expect, it } from "vitest";
import {
  aQuestion,
  aSurvey,
  questionId,
} from "@/features/surveys/__tests__/survey-fixture";
import {
  endingDeletion,
  questionDeletion,
} from "@/features/surveys/lib/flow/editing/deletion";
import { buildFlowModel } from "@/features/surveys/lib/flow/model";

const endings = [
  { id: "thanks", title: "Thanks" },
  { id: "promoters", title: "Tell a friend" },
];

const score = aQuestion("score", {
  logic: [
    {
      id: "low",
      operator: "less_than",
      target: { kind: "question", questionId: questionId("why") },
      value: 7,
    },
  ],
  title: "How likely?",
  type: "nps",
});
const why = aQuestion("why", {
  next: { endingId: "thanks", kind: "ending" },
  title: "What’s missing?",
});
const plain = aQuestion("plain", { title: "Anything else?" });

const model = buildFlowModel(
  aSurvey([score, why, plain], { endings }),
  undefined
);

describe("deleting a step", () => {
  it("can be undone when nothing hangs on it", () => {
    expect(questionDeletion(model, questionId("plain"))).toMatchObject({
      name: "Anything else?",
      restore: { anchor: { after: "why" }, draft: { title: "Anything else?" } },
      warning: null,
    });
  });

  it("says which paths go with it", () => {
    expect(questionDeletion(model, questionId("why"))?.warning).toBe(
      "1 path that starts here goes too. 1 path that leads here is removed. This can’t be undone."
    );
  });

  it("counts the answers that would be lost", () => {
    const stats = {
      byEnding: new Map([["promoters", 1200]]),
      byQuestion: new Map([
        ["plain", { answered: 12, left: 0, reached: 12, stillAnswering: 0 }],
      ]),
      started: 12,
    };
    expect(
      questionDeletion({ ...model, stats }, questionId("plain"))?.warning
    ).toBe("12 answers are deleted with it. This can’t be undone.");
    expect(endingDeletion({ ...model, stats }, "promoters")?.warning).toBe(
      "1,200 responses finished here. They keep their answers."
    );
  });

  it("keeps the last ending", () => {
    expect(endingDeletion(model, "promoters")).toMatchObject({
      endings: [endings[0]],
      warning: null,
    });
    expect(
      endingDeletion(
        buildFlowModel(
          aSurvey([plain], { endings: endings.slice(0, 1) }),
          undefined
        ),
        "thanks"
      )
    ).toBeNull();
  });
});
