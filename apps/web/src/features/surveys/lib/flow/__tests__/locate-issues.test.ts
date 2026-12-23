import { describe, expect, it } from "vitest";
import {
  aQuestion,
  aSurvey,
} from "@/features/surveys/__tests__/survey-fixture";
import { withMoved } from "@/features/surveys/lib/flow/editing/order";
import {
  blockingIssues,
  startIssues,
} from "@/features/surveys/lib/flow/locate-issues";
import { buildFlowModel } from "@/features/surveys/lib/flow/model";

describe("blockingIssues", () => {
  it("points at the step and the branch to fix", () => {
    const pick = aQuestion("pick", {
      config: { choices: ["Price"] },
      logic: [
        {
          id: "rule",
          operator: "equals",
          target: { endingId: "thanks", kind: "ending" },
        },
      ],
      order: 1,
      title: "What matters?",
      type: "single_choice",
    });
    const model = buildFlowModel(
      aSurvey([aQuestion("hello", { title: "Hello" }), pick]),
      undefined
    );

    expect(blockingIssues(model)).toEqual([
      expect.objectContaining({
        message: "Add at least 2 options.",
        place: "Step 2 · What matters?",
        step: { kind: "question", questionId: "pick" },
      }),
      expect.objectContaining({
        message: "Pick a value for this condition.",
        step: { kind: "question", questionId: "pick", ruleId: "rule" },
      }),
    ]);
  });

  it("says what an empty survey needs", () => {
    const [issue] = blockingIssues(buildFlowModel(aSurvey([]), undefined));
    expect(issue).toMatchObject({ place: null, step: null });
  });
});

describe("startIssues", () => {
  it("leads to the start, but for the title, which is written in the bar", () => {
    expect(
      startIssues({ sampleRate: "Too high.", title: "Give it a title." })
    ).toEqual([
      expect.objectContaining({
        message: "Too high.",
        place: "Start",
        step: { kind: "start" },
      }),
      expect.objectContaining({ place: null, step: null }),
    ]);
  });
});

describe("withMoved", () => {
  it("swaps a step with its neighbour and stops at the ends", () => {
    expect(withMoved(["a", "b", "c"], "b", -1)).toEqual(["b", "a", "c"]);
    expect(withMoved(["a", "b", "c"], "b", 1)).toEqual(["a", "c", "b"]);
    expect(withMoved(["a", "b"], "a", -1)).toBeNull();
    expect(withMoved(["a", "b"], "b", 1)).toBeNull();
  });
});
