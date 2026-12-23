import { describe, expect, it } from "vitest";
import {
  aQuestion,
  aSurvey,
  questionId,
} from "@/features/surveys/__tests__/survey-fixture";
import { planConnection } from "@/features/surveys/lib/flow/editing/connect";
import { buildFlowModel } from "@/features/surveys/lib/flow/model";

const model = buildFlowModel(
  aSurvey(
    [
      aQuestion("score", { type: "nps" }),
      aQuestion("intro", { type: "statement" }),
      aQuestion("why"),
    ],
    { endings: [{ id: "thanks", title: "Thanks" }] }
  ),
  undefined
);

const endingNode = model.layout.find(({ kind }) => kind === "ending")?.id ?? "";

describe("drawing a line between two steps", () => {
  it("adds a branch to a question", () => {
    const target = { kind: "question", questionId: questionId("why") };
    expect(planConnection(model, "score", "why")).toMatchObject({
      kind: "rule",
      patch: { logic: [{ target }] },
      questionId: "score",
    });
  });

  it("moves the way on for a statement, which has no answer to branch on", () => {
    expect(planConnection(model, "intro", endingNode)).toEqual({
      kind: "next",
      patch: { next: { endingId: "thanks", kind: "ending" } },
      questionId: "intro",
    });
  });

  it("does not let people walk in circles", () => {
    expect(planConnection(model, "why", "score")).toEqual({
      kind: "problem",
      message: "A path can only lead to a later question.",
    });
  });

  it("ignores a line that starts where no question is", () => {
    expect(planConnection(model, "start", "why")).toBeNull();
  });
});
