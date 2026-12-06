import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HostedSurvey } from "@/features/surveys/components/link/hosted-survey";

const linkPage: { current: unknown } = vi.hoisted(() => ({
  current: undefined,
}));

vi.mock("convex/react", () => ({
  useMutation: () => vi.fn(),
  useQuery: () => linkPage.current,
}));

vi.mock("reflet-sdk/surveys", () => ({
  SurveyCard: () => null,
  useSurveySession: () => null,
}));

const organization = { name: "Acme", slug: "acme" };

afterEach(() => {
  linkPage.current = undefined;
});

describe("hosted survey link", () => {
  it("tells respondents when a scheduled survey opens", () => {
    const opensAt = new Date(2031, 4, 12, 9, 30).getTime();
    linkPage.current = {
      availability: "closed",
      closure: "not_started",
      opensAt,
      organization,
    };

    render(<HostedSurvey surveyId="survey_1" />);

    expect(
      screen.getByRole("heading", { name: /This survey opens on .*2031/ })
    ).toBeInTheDocument();
    expect(screen.getByText("Acme")).toBeInTheDocument();
  });

  it("says a survey that hit its response limit is full, not broken", () => {
    linkPage.current = {
      availability: "closed",
      closure: "full",
      organization,
    };

    render(<HostedSurvey surveyId="survey_1" />);

    expect(
      screen.getByRole("heading", { name: "This survey is full" })
    ).toBeInTheDocument();
  });
});
