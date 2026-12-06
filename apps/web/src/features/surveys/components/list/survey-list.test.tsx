import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SurveyList } from "@/features/surveys/components/list/survey-list";

describe("SurveyList empty state", () => {
  it("invites only people who can create surveys to make one", () => {
    const { rerender } = render(
      <SurveyList orgSlug="acme" statusFilter="all" surveys={[]} />
    );

    expect(screen.queryByText(/Create a survey/)).not.toBeInTheDocument();
    expect(
      screen.getByText(
        "Surveys your organization admins create will show up here."
      )
    ).toBeInTheDocument();

    rerender(
      <SurveyList
        actions={{
          onDelete: vi.fn(),
          onDuplicate: vi.fn(),
          onStatusChange: vi.fn(),
        }}
        orgSlug="acme"
        statusFilter="all"
        surveys={[]}
      />
    );

    expect(screen.getByText(/Create a survey/)).toBeInTheDocument();
  });
});
