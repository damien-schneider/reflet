import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  forgetAll,
  mutationOf,
} from "@/features/surveys/__tests__/convex-fixture";
import { aSurvey } from "@/features/surveys/__tests__/survey-fixture";
import { SaveFoot } from "@/features/surveys/components/editor/start/save-foot";
import { StartInspector } from "@/features/surveys/components/editor/start/start-inspector";
import { useSettingsForm } from "@/features/surveys/hooks/editor/use-settings-form";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";

vi.mock(
  "convex/react",
  () => import("@/features/surveys/__tests__/convex-fixture")
);

const UPDATE = "surveys/mutations:update";

const survey = aSurvey([], {
  completedCount: 12,
  display: { frequency: "once", position: "bottom_right" },
  title: "Checkout survey",
});

function Start({ survey: shown }: { survey: FlowSurvey }) {
  const settings = useSettingsForm(shown);
  return (
    <>
      <StartInspector settings={settings} surveyId={shown._id} />
      <SaveFoot settings={settings} />
    </>
  );
}

beforeEach(forgetAll);

describe("the start of a survey", () => {
  it("offers every moment as one choice and saves the picked one", async () => {
    const user = userEvent.setup();
    render(<Start survey={survey} />);

    const moments = screen.getByRole("radiogroup", { name: "When it shows" });
    expect(moments).toBeVisible();
    expect(screen.getByRole("radio", { name: "From your code" })).toBeChecked();

    await user.click(
      screen.getByRole("radio", { name: "When someone is about to leave" })
    );
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(mutationOf(UPDATE)).toHaveBeenCalledWith(
      expect.objectContaining({
        surveyId: survey._id,
        triggerType: "exit_intent",
      })
    );
  });

  it("does not undo a change somebody else saved meanwhile", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Start survey={survey} />);
    await user.click(screen.getByRole("button", { name: "Center" }));

    rerender(<Start survey={{ ...survey, description: "Set by Ada" }} />);
    expect(screen.getByLabelText("Why you are asking")).toHaveValue(
      "Set by Ada"
    );
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(mutationOf(UPDATE)).toHaveBeenCalledWith(
      expect.objectContaining({
        description: "Set by Ada",
        display: expect.objectContaining({ position: "center" }),
      })
    );
  });

  it("warns that a limit already reached closes the survey", async () => {
    const user = userEvent.setup();
    render(<Start survey={survey} />);
    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();

    await user.type(screen.getByLabelText("Close after"), "10");

    expect(
      screen.getByText(
        "Saving closes the survey: 12 people have already completed it."
      )
    ).toBeVisible();
  });
});
