import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  aListItem,
  aSurvey,
} from "@/features/surveys/__tests__/survey-fixture";
import { SurveysPage } from "@/features/surveys/components/list/surveys-page";
import type { AiSurveyDraft } from "@/features/surveys/hooks/use-ai-draft";
import { answer, resetConvex, sentTo } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { currentAddress, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const { create } = api.surveys.mutations;
const { generateDraft } = api.surveys.ai;
const LIST = "/dashboard/acme/surveys";
const survey = aSurvey([]);
const AI_DRAFT: AiSurveyDraft = {
  description: "",
  questions: [{ required: true, title: "What is missing?", type: "text" }],
  title: "Why trials end",
};

/** An answer that comes when the test says so. */
const later = <Value,>(value: Value) => {
  let arrive: () => void = () => undefined;
  const answered = new Promise<Value>((resolve) => {
    arrive = () => resolve(value);
  });
  return { answered, arrive: () => act(async () => arrive()) };
};

const renderList = () =>
  render(
    <>
      <SurveysPage
        isAdmin
        organizationId={survey.organizationId}
        orgSlug="acme"
      />
      <Toaster />
    </>
  );

const describeIt = async () => {
  await userEvent.type(
    screen.getByLabelText("What do you want to learn?"),
    "Why trial users leave"
  );
  await userEvent.click(screen.getByRole("button", { name: "Draft it" }));
};

const openDialog = () =>
  userEvent.click(screen.getByRole("button", { name: "New survey" }));

beforeAll(pretendLayout);
beforeEach(() => {
  resetConvex();
  answer(api.surveys.queries.list, [aListItem({ id: "live" })]);
  answer(create, survey._id);
  visit(LIST);
});
afterEach(() => {
  act(() => toast.dismiss());
});

describe("a survey written by AI", () => {
  it("opens in the editor", async () => {
    answer(generateDraft, AI_DRAFT);
    renderList();
    await openDialog();
    await describeIt();
    await waitFor(() => expect(currentAddress()).toBe(`${LIST}/survey/edit`));
    expect(sentTo(create)).toEqual([
      expect.objectContaining({ title: "Why trials end" }),
    ]);
  });

  it("is not made once the dialog is closed", async () => {
    const draft = later(AI_DRAFT);
    answer(generateDraft, () => draft.answered);
    renderList();
    await openDialog();
    await describeIt();
    await userEvent.keyboard("{Escape}");
    await draft.arrive();

    expect(sentTo(create)).toEqual([]);
    expect(currentAddress()).toBe(LIST);
  });

  it("is not made once somebody went to another page", async () => {
    const draft = later(AI_DRAFT);
    answer(generateDraft, () => draft.answered);
    answer(api.surveys.queries.list, []);
    const { unmount } = renderList();
    await describeIt();
    visit("/dashboard/acme/health");
    unmount();
    await draft.arrive();

    expect(sentTo(create)).toEqual([]);
    expect(currentAddress()).toBe("/dashboard/acme/health");
  });
});

describe("a survey that is being saved", () => {
  it("opens also when it is the first, and the list takes its place", async () => {
    const saved = later(survey._id);
    answer(create, () => saved.answered);
    answer(api.surveys.queries.list, []);
    const page = renderList();
    await userEvent.click(screen.getByRole("button", { name: /^Blank/ }));
    answer(api.surveys.queries.list, [aListItem({ id: "survey" })]);
    page.rerender(
      <SurveysPage
        isAdmin
        organizationId={survey.organizationId}
        orgSlug="acme"
      />
    );
    await saved.arrive();
    expect(currentAddress()).toBe(`${LIST}/survey/edit`);
  });

  it("moves nobody who closed the dialog, and says where it is", async () => {
    const saved = later(survey._id);
    answer(create, () => saved.answered);
    renderList();
    await openDialog();
    await userEvent.click(screen.getByRole("button", { name: /^Blank/ }));
    await userEvent.keyboard("{Escape}");
    await saved.arrive();
    expect(currentAddress()).toBe(LIST);

    expect(
      await screen.findByText("“Untitled survey” is saved as a draft")
    ).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(currentAddress()).toBe(`${LIST}/survey/edit`);
  });
});
