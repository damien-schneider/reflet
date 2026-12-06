import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { SurveySettings } from "@/features/surveys/components/settings/survey-settings";

const updateSurvey = vi.hoisted(() => vi.fn(() => Promise.resolve(null)));

vi.mock("convex/react", () => ({ useMutation: () => updateSurvey }));

type SurveyProp = ComponentProps<typeof SurveySettings>["survey"];

const survey: SurveyProp = {
  _id: "survey_1" as Id<"surveys">,
  canEdit: true,
  completedCount: 12,
  display: { frequency: "once", position: "bottom_right" },
  status: "active",
  title: "Checkout survey",
  triggerType: "manual",
};

describe("SurveySettings", () => {
  it("saves a title renamed elsewhere instead of reverting it", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<SurveySettings survey={survey} />);

    rerender(<SurveySettings survey={{ ...survey, title: "Renamed" }} />);
    expect(screen.getByLabelText("Title")).toHaveValue("Renamed");
    expect(screen.queryByText("You have unsaved changes.")).toBeNull();

    await user.selectOptions(screen.getByLabelText("Position"), "center");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(updateSurvey).toHaveBeenCalledWith(
      expect.objectContaining({
        display: expect.objectContaining({ position: "center" }),
        title: "Renamed",
      })
    );
  });

  it("warns that a limit already reached closes the survey on save", async () => {
    const user = userEvent.setup();
    render(<SurveySettings survey={survey} />);

    await user.type(screen.getByLabelText("Response limit"), "10");

    expect(
      screen.getByText(
        "Saving closes the survey: 12 people have already completed it."
      )
    ).toBeInTheDocument();
  });

  it("shows members the settings without a way to save them", () => {
    render(<SurveySettings survey={{ ...survey, canEdit: false }} />);

    expect(
      screen.getByText("Only organization admins can change these settings.")
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toBeDisabled();
  });
});
