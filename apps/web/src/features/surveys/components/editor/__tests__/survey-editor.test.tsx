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
import { resetConvex, sentTo } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const { deleteQuestion } = api.surveys.mutations;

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
