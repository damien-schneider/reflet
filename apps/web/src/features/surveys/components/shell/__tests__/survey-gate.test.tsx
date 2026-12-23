import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { aSurvey } from "@/features/surveys/__tests__/survey-fixture";
import { SurveyGate } from "@/features/surveys/components/shell/survey-gate";
import { answer, answerPart, resetConvex } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { getBySlug } = api.organizations.queries;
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

beforeEach(resetConvex);

describe("SurveyGate", () => {
  it("shows the survey in its own workspace", () => {
    answerPart(getBySlug, { _id: survey.organizationId });
    answer(api.surveys.queries.get, survey);
    renderGate();
    expect(
      screen.getByRole("heading", { name: "Globex onboarding" })
    ).toBeVisible();
  });

  it("does not show a survey under another workspace’s address", () => {
    answerPart(getBySlug, { _id: "acme" });
    answer(api.surveys.queries.get, survey);
    renderGate();
    expect(
      screen.getByRole("heading", { level: 1, name: "This survey isn’t here" })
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
