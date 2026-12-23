import { Toaster } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { aSurvey } from "@/features/surveys/__tests__/survey-fixture";
import { SaveFoot } from "@/features/surveys/components/editor/start/save-foot";
import { StartInspector } from "@/features/surveys/components/editor/start/start-inspector";
import { useSettingsForm } from "@/features/surveys/hooks/editor/use-settings-form";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import { announceDeparture } from "@/lib/departure";
import { answer, refuse, resetConvex, sentTo } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { update } = api.surveys.mutations;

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

const saveButton = () => screen.getByRole("button", { name: "Save changes" });

beforeEach(resetConvex);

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
    await user.click(saveButton());

    expect(sentTo(update)).toEqual([
      expect.objectContaining({
        surveyId: survey._id,
        triggerType: "exit_intent",
      }),
    ]);
  });

  it("does not undo a change somebody else saved meanwhile", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Start survey={survey} />);
    await user.click(screen.getByRole("button", { name: "Center" }));

    rerender(<Start survey={{ ...survey, description: "Set by Ada" }} />);
    expect(screen.getByLabelText("Why you are asking")).toHaveValue(
      "Set by Ada"
    );
    await user.click(saveButton());

    expect(sentTo(update)).toEqual([
      expect.objectContaining({
        description: "Set by Ada",
        display: expect.objectContaining({ position: "center" }),
      }),
    ]);
  });

  it("keeps what is typed while it saves", async () => {
    let finish: () => void = () => undefined;
    const saving = new Promise<null>((resolve) => {
      finish = () => resolve(null);
    });
    answer(update, () => saving);
    const { rerender } = render(<Start survey={survey} />);
    const words = screen.getByLabelText("Why you are asking");
    await userEvent.type(words, "To learn");
    await userEvent.click(saveButton());
    const waiting = screen.getByRole("button", { name: "Saving…" });
    expect(waiting).toHaveAttribute("aria-disabled", "true");
    expect(waiting).not.toHaveAttribute("disabled");
    await userEvent.type(words, " more");
    rerender(<Start survey={{ ...survey, description: "To learn" }} />);
    await act(async () => finish());

    expect(words).toHaveValue("To learn more");
    expect(saveButton()).not.toHaveAttribute("aria-disabled", "true");
  });

  it("says beside the button that it is saved, until the next change", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Start survey={survey} />);
    const words = screen.getByLabelText("Why you are asking");
    await user.type(words, "To learn");
    await user.click(saveButton());
    rerender(<Start survey={{ ...survey, description: "To learn" }} />);

    expect(screen.getByText("Saved")).toHaveRole("status");
    expect(saveButton()).toHaveAttribute("aria-disabled", "true");
    expect(screen.queryByRole("button", { name: "Undo changes" })).toBeNull();

    await user.type(words, " more");
    expect(screen.getByText(/^Not saved yet/)).toHaveRole("status");
    expect(screen.queryByText("Saved")).toBeNull();
    expect(saveButton()).not.toHaveAttribute("aria-disabled", "true");
  });

  it("tells somebody who left that their change was not saved", async () => {
    let fail: () => void = () => undefined;
    answer(
      update,
      () =>
        new Promise((_resolve, reject) => {
          fail = () => reject(new Error("offline"));
        })
    );
    render(<Toaster />);
    const page = render(<Start survey={survey} />);
    await userEvent.type(screen.getByLabelText("Why you are asking"), "Why");
    await userEvent.click(saveButton());
    announceDeparture("/dashboard/acme/roadmap");
    page.unmount();
    fail();
    expect(
      await screen.findByText(
        "“Checkout survey”: Couldn’t save the settings. Try again.",
        { selector: "h2" }
      )
    ).toBeVisible();
  });

  it("says there why saving failed, and keeps the change", async () => {
    refuse(update);
    const user = userEvent.setup();
    render(<Start survey={survey} />);
    const words = screen.getByLabelText("Why you are asking");
    await user.type(words, "To learn");
    await user.click(saveButton());

    expect(
      screen.getByText("Couldn’t save the settings. Try again.")
    ).toHaveRole("status");
    expect(words).toHaveValue("To learn");
    expect(saveButton()).not.toHaveAttribute("aria-disabled", "true");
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
