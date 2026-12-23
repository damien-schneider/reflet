import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { FunctionArgs } from "convex/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  aQuestion,
  aSurvey,
  responseId,
} from "@/features/surveys/__tests__/survey-fixture";
import { ResponsesPage } from "@/features/surveys/components/responses/responses-page";
import type {
  ResponseDetail,
  ResponseSummary,
} from "@/features/surveys/lib/responses/response-types";
import { answer, resetConvex } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { currentAddress, visit } from "@/testing/fake-navigation";

vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const PAGE = "/dashboard/acme/surveys/s/responses";
const { getResponse, listResponses } = api.surveys.queries;

const score = aQuestion("score", { title: "How likely?", type: "nps" });
const reason = aQuestion("reason", { title: "What went wrong?" });
const love = aQuestion("love", { title: "What do you love?" });
const survey = aSurvey([score, reason, love], { responseCount: 2 });

const summary = (
  id: string,
  overrides: Partial<ResponseSummary> = {}
): ResponseSummary => ({
  _id: responseId(id),
  answers: [
    {
      questionId: score._id,
      questionTitle: "How likely?",
      questionType: "nps",
      value: 9,
    },
  ],
  channel: "in_app",
  completedAt: undefined,
  endingId: undefined,
  pageUrl: undefined,
  respondent: { identified: true, name: "Ada Okafor" },
  startedAt: 0,
  status: "completed",
  ...overrides,
});

const ada = summary("ada");
const stranger = summary("stranger", {
  respondent: { id: "abc123def", identified: false },
  status: "abandoned",
});

const detail = (row: ResponseSummary): ResponseDetail => ({
  ...row,
  durationMs: 41_000,
  ending:
    row.status === "completed" ? { id: "default", title: "Thank you!" } : null,
  steps: [
    {
      config: undefined,
      outcome: "answered",
      questionId: score._id,
      questionTitle: "How likely?",
      questionType: "nps",
      value: 9,
    },
    {
      config: undefined,
      outcome: row.status === "completed" ? "skipped" : "left",
      questionId: love._id,
      questionTitle: "What do you love?",
      questionType: "text",
      value: null,
    },
  ],
  surveyId: survey._id,
});

const renderPage = (responseCount = 2) =>
  render(
    <ResponsesPage orgSlug="acme" survey={{ ...survey, responseCount }} />
  );

const everybody = {
  continueCursor: "",
  isDone: true,
  page: [ada, stranger],
};

beforeEach(() => {
  pretendLayout();
  visit(PAGE);
  resetConvex();
  answer(listResponses, everybody);
  answer(getResponse, (args) => {
    const open = [ada, stranger].find(({ _id }) => _id === args.responseId);
    return open ? detail(open) : null;
  });
});

describe("ResponsesPage", () => {
  it("opens the newest response with every step the person saw", () => {
    renderPage();

    expect(
      screen.getByRole("heading", { level: 2, name: "Ada Okafor" })
    ).toBeVisible();
    expect(screen.getByText("Finished in 41s")).toBeVisible();
    expect(screen.getByText("Skipped")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Thank you!" })).toBeVisible();
    // Step 2 belongs to a branch Ada did not take, so her path goes 1, 3.
    expect(
      screen.queryByRole("heading", { name: "What went wrong?" })
    ).not.toBeInTheDocument();
    expect(screen.getByText("3")).toBeVisible();
  });

  it("moves to the next person with J and says so", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.keyboard("j");

    expect(
      screen.getByRole("heading", { level: 2, name: "Anonymous · abc123" })
    ).toBeVisible();
    expect(screen.getByText("Left the survey here")).toBeVisible();
    expect(currentAddress()).toBe(`${PAGE}?response=stranger`);
    expect(
      screen.getByRole("button", { name: "Next response" })
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("counts everybody, also the ones that are not loaded yet", async () => {
    const user = userEvent.setup();
    renderPage(57);
    expect(screen.getByText("1 of 57")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Who: Everyone" }));
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Left partway" })
    );

    expect(screen.getByText("1 of 2")).toBeVisible();
  });

  it("asks only for the people who left partway", async () => {
    const list = vi.fn(
      (_args: FunctionArgs<typeof listResponses>) => everybody
    );
    answer(listResponses, list);
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole("button", { name: "Who: Everyone" }));
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Left partway" })
    );

    expect(currentAddress()).toBe(`${PAGE}?status=abandoned`);
    expect(list).toHaveBeenLastCalledWith({
      paginationOpts: expect.anything(),
      status: "abandoned",
      surveyId: survey._id,
    });
  });

  it("says when a link points at a response that is gone", () => {
    visit(`${PAGE}?response=unknown`);
    renderPage();

    expect(
      screen.getByRole("heading", { name: "This response isn’t here" })
    ).toBeVisible();
    const list = screen.getByRole("list", { name: "Responses" });
    expect(within(list).getAllByRole("link")).toHaveLength(2);
  });
});
