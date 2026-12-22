import { act, render, screen } from "@testing-library/react";
import type { FunctionReference } from "convex/server";
import { getFunctionName } from "convex/server";
import { Suspense } from "react";
import { describe, expect, it, vi } from "vitest";
import SurveyDetailPage from "@/features/surveys/components/detail/survey-detail-page";

const queryResults = new Map<string, unknown>();

vi.mock("convex/react", () => ({
  useMutation: () => vi.fn(),
  useQuery: (reference: FunctionReference<"query">) =>
    queryResults.get(getFunctionName(reference)),
}));

describe("SurveyDetailPage", () => {
  it("doesn't show a survey under another organization's URL", async () => {
    queryResults.set("organizations/queries:getBySlug", { _id: "org_acme" });
    queryResults.set("surveys/queries:get", {
      _id: "survey_1",
      organizationId: "org_globex",
      title: "Globex onboarding",
    });

    const params = Promise.resolve({ orgSlug: "acme", surveyId: "survey_1" });
    await act(async () => {
      render(
        <Suspense fallback={null}>
          <SurveyDetailPage params={params} />
        </Suspense>
      );
      await params;
    });

    expect(screen.getByText("Survey not found")).toBeInTheDocument();
    expect(screen.queryByText("Globex onboarding")).not.toBeInTheDocument();
  });
});
