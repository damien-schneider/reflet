import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { setViewportWidth } from "@/components/page/__tests__/viewport.fixtures";
import {
  aQuestion,
  aSurvey,
} from "@/features/surveys/__tests__/survey-fixture";
import { SurveyEditor } from "@/features/surveys/components/editor/survey-editor";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import { allSent, refuse, resetConvex, sentTo } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const { deleteQuestion, update, updateStatus } = api.surveys.mutations;

const [first, second, third] = [
  aQuestion("first"),
  aQuestion("second"),
  aQuestion("third"),
];
const survey = aSurvey([first, second, third]);

const button = (name: string) => screen.getByRole("button", { name });
/** A row says its number first, and its handle "Reorder". */
const row = (name: string) =>
  screen.getByRole("button", { name: new RegExp(`^(Step ?\\d ?)?${name}$`) });
const heading = (name: string) => screen.getByRole("heading", { name });

const openEditor = (shown: FlowSurvey = survey) => {
  const { rerender } = render(<SurveyEditor orgSlug="acme" survey={shown} />);
  return (next: FlowSurvey) =>
    rerender(<SurveyEditor orgSlug="acme" survey={next} />);
};

beforeEach(() => {
  resetConvex();
  pretendLayout();
  setViewportWidth(390);
});

describe("the focus in the editor of a phone", () => {
  it.each([
    ["Start", "Start"],
    ["Question second", "Step 2"],
    ["Thank you!", "Ending"],
  ])("goes to %s when it opens, and back to its row", async (name, title) => {
    const user = userEvent.setup();
    openEditor();
    row(name).focus();
    await user.keyboard("{Enter}");
    expect(heading(title)).toHaveFocus();

    await user.click(button("Back to the steps"));
    expect(row(name)).toHaveFocus();
  });

  it("goes to the title when the changes to the start are undone", async () => {
    const user = userEvent.setup();
    openEditor();
    await user.click(row("Start"));
    await user.click(button("Center"));
    await user.click(button("Undo changes"));
    expect(screen.queryByRole("button", { name: "Undo changes" })).toBeNull();
    await waitFor(() => expect(heading("Start")).toHaveFocus());
  });

  it("goes to the row that moves up when a step is deleted", async () => {
    const user = userEvent.setup();
    const show = openEditor();
    await user.click(row("Question second"));
    await user.click(button("More for this step"));
    await user.click(
      await screen.findByRole("menuitem", { name: "Delete step" })
    );
    expect(sentTo(deleteQuestion)).toEqual([{ questionId: second._id }]);

    show(aSurvey([first, third]));
    await waitFor(() => expect(row("Question third")).toHaveFocus());
  });

  it("goes there too when a warning came first", async () => {
    const user = userEvent.setup();
    const ending = { kind: "ending", endingId: "default" } as const;
    const last = aQuestion("third", { next: ending });
    const show = openEditor(aSurvey([first, second, last]));
    await user.click(row("Question third"));
    await user.click(button("More for this step"));
    await user.click(
      await screen.findByRole("menuitem", { name: "Delete step" })
    );
    await user.click(
      await screen.findByRole("button", { name: "Delete step" })
    );

    show(aSurvey([first, second]));
    await waitFor(() => expect(row("Thank you!")).toHaveFocus());
  });

  it("goes to the list when a teammate deletes the open step", async () => {
    const user = userEvent.setup();
    const show = openEditor();
    await user.click(row("Question first"));
    show(aSurvey([second, third]));
    expect(row("Question second")).toHaveFocus();
  });

  it("returns to the step when its preview closes", async () => {
    const user = userEvent.setup();
    openEditor();
    await user.click(row("Question second"));
    await user.click(button("Survey state: Live"));
    await user.click(await screen.findByRole("menuitem", { name: "Preview" }));
    await user.click(button("Close the preview"));
    expect(heading("Step 2")).toHaveFocus();
  });

  it("stays where somebody is while the survey changes around them", async () => {
    const user = userEvent.setup();
    const show = openEditor();
    await user.click(row("Question first"));
    const words = screen.getByRole("textbox", { name: "Question" });
    await user.click(words);
    show(aSurvey([first, third]));
    expect(words).toHaveFocus();
  });
});

describe("the focus in the editor beside the map", () => {
  beforeEach(() => setViewportWidth(1440));

  it("stays on the row that opened a step, and returns when it closes", async () => {
    const user = userEvent.setup();
    openEditor();
    await user.click(row("Question second"));
    expect(row("Question second")).toHaveFocus();

    await user.click(button("Close this step"));
    expect(row("Question second")).toHaveFocus();
  });
});

describe("going live with changes to the start that are not saved", () => {
  const draft = aSurvey([first], {
    status: "draft",
    triggerType: "page_visit",
  });

  const showTo = async (percent: string) => {
    await userEvent.click(row("Start"));
    const field = screen.getByLabelText("Show it to");
    await userEvent.clear(field);
    await userEvent.type(field, percent);
  };

  beforeEach(() => setViewportWidth(1440));

  it.each(["draft", "paused"] as const)(
    "saves them first for a %s survey",
    async (status) => {
      openEditor({ ...draft, status });
      await showTo("5");
      await userEvent.click(button(status === "draft" ? "Publish" : "Resume"));

      await waitFor(() => expect(allSent()).toHaveLength(2));
      expect(allSent()).toEqual([
        [
          "surveys/mutations:update",
          expect.objectContaining({ triggerConfig: { sampleRate: 5 } }),
        ],
        [
          "surveys/mutations:updateStatus",
          { status: "active", surveyId: draft._id },
        ],
      ]);
    }
  );

  it("saves them first from the menu of the state too", async () => {
    openEditor(draft);
    await showTo("5");
    await userEvent.click(button("Survey state: Draft"));
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Publish" })
    );
    await waitFor(() => expect(sentTo(updateStatus)).toHaveLength(1));
    expect(sentTo(update)).toHaveLength(1);
  });

  it("stops with the reason when they are refused", async () => {
    refuse(update);
    openEditor(draft);
    await showTo("5");
    await userEvent.click(row("Question first"));
    await userEvent.click(button("Publish"));

    expect(
      await screen.findByText("Couldn’t save the settings. Try again.")
    ).toBeVisible();
    expect(sentTo(updateStatus)).toEqual([]);
  });

  it("waits for a mistake in them, and says where it is", async () => {
    openEditor(draft);
    await showTo("0");
    expect(button("Publish")).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(row("Question first"));
    await userEvent.click(screen.getByRole("button", { name: /^1 ?to fix$/ }));
    await userEvent.click(
      await screen.findByRole("button", { name: /from 1 to 100\.\s*Start/ })
    );
    expect(screen.getByLabelText("Show it to")).toBeInvalid();
  });

  it("sends nothing but the state when all is saved", async () => {
    openEditor(draft);
    await userEvent.click(button("Publish"));
    await waitFor(() => expect(sentTo(updateStatus)).toHaveLength(1));
    expect(sentTo(update)).toEqual([]);
  });
});
