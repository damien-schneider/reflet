import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  aQuestion,
  aSurvey,
  questionId,
} from "@/features/surveys/__tests__/survey-fixture";
import { AddStepPopover } from "@/features/surveys/components/editor/add-step/add-step-popover";
import type { AiSurveyDraft } from "@/features/surveys/hooks/use-ai-draft";
import { selectedFlowStepAtom } from "@/store/surveys";
import { answer, resetConvex, sentTo } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const { insertSteps } = api.surveys.mutations;
const AI_DRAFT: AiSurveyDraft = {
  description: "",
  questions: [{ required: true, title: "What is missing?", type: "text" }],
  title: "Why trials end",
};

const openPopover = async () => {
  const store = createStore();
  render(
    <Provider store={store}>
      <AddStepPopover
        anchor={{ after: questionId("a") }}
        survey={aSurvey([aQuestion("a")])}
        trigger={<button type="button">Add a step</button>}
      />
    </Provider>
  );
  await userEvent.click(screen.getByRole("button", { name: "Add a step" }));
  return () => store.get(selectedFlowStepAtom);
};

const pickText = async () => {
  const kinds = await screen.findByRole("list", { name: "Add a question" });
  await userEvent.click(
    within(kinds).getByRole("button", { name: /^Free text/ })
  );
};

const describeSteps = async () => {
  await openPopover();
  await userEvent.type(
    await screen.findByLabelText("Or describe what to ask"),
    "What is missing{Enter}"
  );
};

beforeAll(pretendLayout);
beforeEach(() => {
  resetConvex();
  answer(insertSteps, [questionId("b")]);
  visit("/dashboard/acme/surveys/survey/edit");
});

describe("AddStepPopover", () => {
  it("adds the steps AI wrote", async () => {
    answer(api.surveys.ai.generateDraft, AI_DRAFT);
    await describeSteps();
    await waitFor(() => expect(sentTo(insertSteps)).toHaveLength(1));
  });

  it("adds nothing once it is closed", async () => {
    let arrive: () => void = () => undefined;
    const written = new Promise<AiSurveyDraft>((resolve) => {
      arrive = () => resolve(AI_DRAFT);
    });
    answer(api.surveys.ai.generateDraft, () => written);
    await describeSteps();
    await userEvent.keyboard("{Escape}");
    await act(async () => arrive());
    expect(sentTo(insertSteps)).toEqual([]);
  });

  it("opens the new step, unless it was closed before that was saved", async () => {
    let finish: () => void = () => undefined;
    const saved = new Promise<ReturnType<typeof questionId>[]>((resolve) => {
      finish = () => resolve([questionId("b")]);
    });
    const selected = await openPopover();
    answer(insertSteps, () => saved);
    await pickText();
    await userEvent.keyboard("{Escape}");
    await act(async () => finish());
    expect(selected()).toBeNull();

    answer(insertSteps, [questionId("c")]);
    await userEvent.click(screen.getByRole("button", { name: "Add a step" }));
    await pickText();
    await waitFor(() =>
      expect(selected()).toMatchObject({ questionId: questionId("c") })
    );
  });
});
