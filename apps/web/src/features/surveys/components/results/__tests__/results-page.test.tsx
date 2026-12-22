import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  answers,
  forgetAll,
} from "@/features/surveys/__tests__/convex-fixture";
import {
  aQuestion,
  aStat,
  aSurvey,
  countsFrom,
  someAnalytics,
} from "@/features/surveys/__tests__/survey-fixture";
import { ResultsPage } from "@/features/surveys/components/results/results-page";

vi.mock(
  "convex/react",
  () => import("@/features/surveys/__tests__/convex-fixture")
);
vi.mock(
  "next/navigation",
  () => import("@/features/surveys/__tests__/navigation-fixture")
);

const score = aQuestion("score", { title: "How likely?", type: "nps" });
const reason = aQuestion("reason", {
  order: 1,
  title: "What should we improve?",
});
const survey = aSurvey([score, reason], { responseCount: 40 });

const analytics = someAnalytics({
  abandonedResponses: 12,
  completedResponses: 28,
  completionRate: 70,
  endings: [{ count: 28, endingId: "default", title: "Thank you!" }],
  firstResponseAt: Date.UTC(2026, 9, 4),
  medianCompletionMs: 72_000,
  questionStats: [
    aStat(score, {
      answered: 36,
      distribution: countsFrom(0, [0, 0, 2, 0, 0, 2, 2, 5, 3, 10, 12]),
      left: 4,
    }),
    aStat({ ...reason, order: 1 }, { answered: 28, left: 8 }),
  ],
  totalResponses: 40,
});

const getAnalytics = vi.fn<(args: unknown) => unknown>();

beforeEach(() => {
  forgetAll();
  getAnalytics.mockReturnValue(analytics);
  answers.set("surveys/analytics:getAnalytics", getAnalytics);
  window.history.replaceState(null, "", "/dashboard/acme/surveys/survey");
});

const renderResults = () =>
  render(<ResultsPage orgSlug="acme" survey={survey} />);

describe("ResultsPage", () => {
  it("has one step per question, with its figure", () => {
    renderResults();
    expect(screen.getByRole("heading", { name: "How likely?" })).toBeVisible();
    // 22 promoters and 6 detractors out of 36.
    expect(screen.getByText("+44")).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "28 people finished" })
    ).toBeVisible();
  });

  it("links to the step that loses the most people", () => {
    renderResults();
    const worst = screen.getByRole("link", {
      name: "Step 2 loses the most people. 8 of the 36 who saw it stopped there, 22%.",
    });
    expect(worst).toHaveAttribute("href", "#step-2");
  });

  it("asks for the chosen period and keeps it in the address", async () => {
    const user = userEvent.setup();
    renderResults();
    await user.click(screen.getByRole("button", { name: "Period: All time" }));
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Last 7 days" })
    );
    expect(window.location.search).toBe("?period=7d");
    expect(getAnalytics).toHaveBeenLastCalledWith({
      period: "7d",
      surveyId: survey._id,
    });
  });

  it("does not pretend when there is nothing yet", () => {
    getAnalytics.mockReturnValue(someAnalytics());
    render(
      <ResultsPage
        orgSlug="acme"
        survey={aSurvey([score], { linkEnabled: true })}
      />
    );
    expect(
      screen.getByRole("heading", { name: "Waiting for the first answer" })
    ).toBeVisible();
    expect(screen.getByText("Answer it yourself")).toBeVisible();
    expect(screen.queryByText("0%")).not.toBeInTheDocument();
  });
});
