import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { setViewportWidth } from "@/components/page/__tests__/viewport.fixtures";
import {
  aQuestion,
  aSurvey,
} from "@/features/surveys/__tests__/survey-fixture";
import { EditorBar } from "@/features/surveys/components/editor/bar/editor-bar";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import { buildFlowModel } from "@/features/surveys/lib/flow/model";
import { answerLater, resetConvex, sentTo } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const bar = (overrides: Partial<FlowSurvey> = {}) => (
  <EditorBar
    model={buildFlowModel(
      aSurvey([aQuestion("score")], { responseCount: 4, ...overrides }),
      undefined
    )}
    orgSlug="acme"
    settings={{ issues: {}, save: async () => true }}
  />
);

const renderBar = (overrides?: Partial<FlowSurvey>) => render(bar(overrides));

beforeEach(() => {
  resetConvex();
  pretendLayout();
  setViewportWidth(1440);
});

describe("EditorBar", () => {
  it("ends with the state and then Share, like the results", () => {
    renderBar();
    const names = screen
      .getAllByRole("button")
      .map((button) => button.getAttribute("aria-label") ?? button.textContent);
    expect(names.slice(-2)).toEqual(["Survey state: Live", "Share"]);
    expect(screen.getByRole("link", { name: "Results" })).toBeVisible();
  });

  it("moves Preview, Share and Results into the state menu on a phone", async () => {
    setViewportWidth(390);
    const user = userEvent.setup();
    renderBar();
    expect(
      screen.queryByRole("button", { name: "Share" })
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Survey state: Live" })
    );
    expect(
      await screen.findByRole("menuitem", { name: "Preview" })
    ).toBeVisible();
    expect(screen.getByRole("menuitem", { name: "Results" })).toHaveAttribute(
      "href",
      "/dashboard/acme/surveys/survey"
    );
    await user.click(screen.getByRole("menuitem", { name: "Share" }));
    expect(
      await screen.findByRole("dialog", { name: "Share this survey" })
    ).toBeVisible();
  });

  it.each(["{Enter}", "{Escape}"])(
    "gives the focus back to the name after %s",
    async (key) => {
      const user = userEvent.setup();
      renderBar();
      await user.click(screen.getByRole("button", { name: /^Rename/ }));
      expect(
        screen.getByRole("textbox", { name: "Survey name" })
      ).toHaveFocus();
      await user.keyboard(`Loyalty${key}`);
      expect(screen.getByRole("button", { name: /^Rename/ })).toHaveFocus();
      expect(sentTo(api.surveys.mutations.update)).toHaveLength(
        key === "{Enter}" ? 1 : 0
      );
    }
  );

  it.each([1440, 390])(
    "moves the focus from Publish to the new state at %i pixels",
    async (width) => {
      setViewportWidth(width);
      const finish = answerLater(api.surveys.mutations.updateStatus);
      const { rerender } = renderBar({ status: "draft" });
      const publish = screen.getByRole("button", { name: "Publish" });
      await userEvent.click(publish);
      expect(publish).toHaveAttribute("aria-disabled", "true");
      expect(publish).not.toHaveAttribute("disabled");
      expect(publish).toHaveFocus();

      rerender(bar({ status: "active" }));
      await finish(null);
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Survey state: Live" })
        ).toHaveFocus()
      );
    }
  );

  it("keeps Share on the bar for members, who have no menu", () => {
    setViewportWidth(390);
    renderBar({ canEdit: false });
    expect(screen.getByRole("button", { name: "Share" })).toBeVisible();
  });
});
