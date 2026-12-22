import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  answers,
  forgetAll,
} from "@/features/surveys/__tests__/convex-fixture";
import { aSurvey } from "@/features/surveys/__tests__/survey-fixture";
import { SurveyGate } from "@/features/surveys/components/shell/survey-gate";

vi.mock(
  "convex/react",
  () => import("@/features/surveys/__tests__/convex-fixture")
);

const survey = aSurvey([], { title: "Globex onboarding" });

const renderGate = () =>
  render(
    <SurveyGate
      fallback={<p>One moment</p>}
      orgSlug="acme"
      surveyId={survey._id}
    >
      {({ title }) => <h1>{title}</h1>}
    </SurveyGate>
  );

beforeEach(forgetAll);

describe("SurveyGate", () => {
  it("shows the survey in its own workspace", () => {
    answers.set("organizations/queries:getBySlug", () => ({
      _id: survey.organizationId,
    }));
    answers.set("surveys/queries:get", () => survey);
    renderGate();
    expect(
      screen.getByRole("heading", { name: "Globex onboarding" })
    ).toBeVisible();
  });

  it("does not show a survey under another workspace's address", () => {
    answers.set("organizations/queries:getBySlug", () => ({ _id: "acme" }));
    answers.set("surveys/queries:get", () => survey);
    renderGate();
    expect(
      screen.getByRole("heading", { level: 1, name: "Survey not found" })
    ).toBeVisible();
    expect(screen.queryByText("Globex onboarding")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "See all surveys" })
    ).toHaveAttribute("href", "/dashboard/acme/surveys");
  });

  it("holds the shape of the page while it loads", () => {
    renderGate();
    expect(screen.getByText("One moment")).toBeVisible();
  });
});
