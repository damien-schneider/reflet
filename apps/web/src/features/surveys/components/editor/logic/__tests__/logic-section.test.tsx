import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  aQuestion,
  questionId,
} from "@/features/surveys/__tests__/survey-fixture";
import { LogicSection } from "@/features/surveys/components/editor/logic/logic-section";

const onSave = vi.fn();

const firstRule = {
  id: "rule-1",
  operator: "equals",
  target: { kind: "question", questionId: questionId("why") },
  value: 0,
} as const;

const score = aQuestion("score", {
  logic: [firstRule],
  order: 0,
  title: "How likely are you to recommend us?",
  type: "nps",
});
const why = aQuestion("why", {
  order: 1,
  required: false,
  title: "What fell short?",
});
const endings = [{ id: "thanks", title: "Thanks for the feedback" }];

const renderLogic = (question = score) =>
  render(
    <LogicSection
      endings={endings}
      onSave={onSave}
      question={question}
      questions={[score, why]}
    />
  );

describe("LogicSection", () => {
  afterEach(() => onSave.mockClear());

  it("saves the condition, value and destination picked for a branch", async () => {
    const user = userEvent.setup();
    renderLogic();

    await user.selectOptions(
      screen.getByLabelText("Condition for branch 1"),
      "less_than"
    );
    expect(onSave).toHaveBeenLastCalledWith({
      logic: [{ ...firstRule, operator: "less_than" }],
    });

    await user.selectOptions(screen.getByLabelText("Value for branch 1"), "7");
    expect(onSave).toHaveBeenLastCalledWith({
      logic: [{ ...firstRule, value: 7 }],
    });

    await user.selectOptions(
      screen.getByLabelText("Go to"),
      "Thanks for the feedback"
    );
    expect(onSave).toHaveBeenLastCalledWith({
      logic: [{ ...firstRule, target: { endingId: "thanks", kind: "ending" } }],
    });
  });

  it("drops the value when the condition only checks whether it was answered", async () => {
    const user = userEvent.setup();
    renderLogic();

    await user.selectOptions(
      screen.getByLabelText("Condition for branch 1"),
      "skipped"
    );

    expect(onSave).toHaveBeenLastCalledWith({
      logic: [{ id: "rule-1", operator: "skipped", target: firstRule.target }],
    });
  });

  it("adds a branch that does something: unhappy people skip the step that comes next anyway", async () => {
    const user = userEvent.setup();
    renderLogic();

    await user.click(screen.getByRole("button", { name: "Add a branch" }));

    expect(onSave).toHaveBeenLastCalledWith({
      logic: [
        firstRule,
        {
          id: expect.any(String),
          operator: "less_than",
          target: { endingId: "thanks", kind: "ending" },
          value: 7,
        },
      ],
    });
  });

  it("sends everyone else where they are told, or on to the next step", async () => {
    const user = userEvent.setup();
    renderLogic();
    const everyoneElse = screen.getByLabelText("Everyone else goes to");

    expect(everyoneElse).toHaveDisplayValue("Next: 2. What fell short?");
    await user.selectOptions(everyoneElse, "Thanks for the feedback");

    expect(onSave).toHaveBeenLastCalledWith({
      next: { endingId: "thanks", kind: "ending" },
    });
  });

  it("offers no branches after a statement", () => {
    renderLogic(
      aQuestion("hello", { order: 0, title: "Hello", type: "statement" })
    );

    expect(screen.queryByRole("button", { name: "Add a branch" })).toBeNull();
    expect(screen.getByLabelText("Everyone goes to")).toBeInTheDocument();
  });
});
