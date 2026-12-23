import type { FlowQuestion, SurveyEnding } from "@reflet/survey-core";
import { describe, expect, it } from "vitest";
import {
  aQuestion,
  aSurvey,
  questionId,
} from "@/features/surveys/__tests__/survey-fixture";
import { flowConnections } from "@/features/surveys/lib/flow/map/connections";
import {
  buildFlowEdges,
  buildFlowNodes,
  reachableInsertAnchor,
} from "@/features/surveys/lib/flow/map/elements";
import { placeFlow } from "@/features/surveys/lib/flow/map/places";
import { buildFlowModel } from "@/features/surveys/lib/flow/model";
import type { QuestionId } from "@/store/surveys";

const endings: SurveyEnding[] = [
  { id: "thanks", title: "Thanks" },
  { id: "promoters", title: "Thank you!" },
];

const toThanks = { endingId: "thanks", kind: "ending" } as const;

const branchingFlow = [
  aQuestion("score", {
    logic: [
      {
        id: "low",
        operator: "less_than",
        target: { kind: "question", questionId: questionId("why-low") },
        value: 7,
      },
    ],
    next: { endingId: "promoters", kind: "ending" },
    order: 0,
    title: "How likely?",
    type: "nps",
  }),
  aQuestion("why-low", { next: toThanks, order: 1, title: "What’s missing?" }),
];

const linearFlow = [
  aQuestion("first", { order: 0 }),
  aQuestion("second", { order: 1 }),
];

const connected = (questions: FlowQuestion<QuestionId>[]) =>
  flowConnections(questions, endings);

describe("reachableInsertAnchor", () => {
  const branching = {
    connections: connected(branchingFlow),
    questions: branchingFlow,
  };

  it("splits the last step’s jump to an ending when nothing is selected", () => {
    expect(reachableInsertAnchor(branching, null)).toEqual({
      after: "why-low",
      splits: { questionId: "why-low" },
    });
  });

  it("splits the selected step’s explicit default path", () => {
    expect(
      reachableInsertAnchor(branching, {
        kind: "question",
        questionId: questionId("score"),
      })
    ).toEqual({ after: "score", splits: { questionId: "score" } });
  });

  it("inserts right after a linear step without rewiring", () => {
    expect(
      reachableInsertAnchor(
        { connections: connected(linearFlow), questions: linearFlow },
        { kind: "question", questionId: questionId("first") }
      )
    ).toEqual({ after: "first" });
  });

  it("inserts first when the start is selected", () => {
    expect(reachableInsertAnchor(branching, { kind: "start" })).toEqual({
      after: null,
    });
  });
});

describe("the drawn flow", () => {
  const model = buildFlowModel(aSurvey(branchingFlow, { endings }), undefined);
  const drawn = { model, places: placeFlow(model.layout, {}) };

  it("names every branch and leaves a single way unlabelled", () => {
    expect(buildFlowEdges(drawn).map((edge) => edge.data?.label)).toEqual([
      null,
      "Score 6 or less",
      "Everyone else",
      null,
    ]);
    expect(buildFlowEdges(drawn)[1]?.data?.place).toBe(
      "between “How likely?” and “What’s missing?”"
    );
  });

  it("marks the branch being edited and the step that is open", () => {
    expect(
      buildFlowEdges(drawn, "low").filter(({ selected }) => selected)
    ).toHaveLength(1);
    expect(
      buildFlowNodes(drawn, "why-low").find(({ selected }) => selected)?.id
    ).toBe("why-low");
  });
});
