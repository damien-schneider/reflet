import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  aListItem,
  aSurvey,
} from "@/features/surveys/__tests__/survey-fixture";
import { SurveysPage } from "@/features/surveys/components/list/surveys-page";
import { answer, resetConvex, sentTo } from "@/testing/fake-convex";
import { currentAddress, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const live = aListItem({
  id: "live",
  responseCount: 57,
  status: "active",
  title: "Customer loyalty",
});
const draft = aListItem({ id: "draft", title: "Why did you leave?" });

const renderList = (isAdmin = true) =>
  render(
    <SurveysPage
      isAdmin={isAdmin}
      organizationId={aSurvey([]).organizationId}
      orgSlug="acme"
    />
  );

beforeEach(() => {
  resetConvex();
  answer(api.surveys.queries.list, [live, draft]);
  visit("/dashboard/acme/surveys");
});

describe("SurveysPage", () => {
  it("opens the results of a live survey and the editor of a draft", () => {
    renderList();
    expect(
      screen.getByRole("link", { name: "Customer loyalty, Live" })
    ).toHaveAttribute("href", "/dashboard/acme/surveys/live");
    expect(
      screen.getByRole("link", { name: "Why did you leave?, Draft" })
    ).toHaveAttribute("href", "/dashboard/acme/surveys/draft/edit");
  });

  it("keeps the filter in the address", async () => {
    const user = userEvent.setup();
    renderList();
    await user.click(screen.getByRole("button", { name: "Show: All surveys" }));
    await user.click(
      await screen.findByRole("menuitemradio", { name: /Drafts/ })
    );
    expect(currentAddress()).toBe("/dashboard/acme/surveys?status=draft");
    expect(screen.queryByText("Customer loyalty")).not.toBeInTheDocument();
  });

  it("pauses a survey from its menu", async () => {
    const user = userEvent.setup();
    renderList();
    await user.click(
      screen.getByRole("button", { name: "More for Customer loyalty" })
    );
    await user.click(await screen.findByRole("menuitem", { name: "Pause" }));
    expect(sentTo(api.surveys.mutations.updateStatus)).toEqual([
      { status: "paused", surveyId: live._id },
    ]);
  });

  it("lets a member read, and says who can change things", () => {
    renderList(false);
    expect(
      screen.getByRole("link", { name: "Customer loyalty, Live" })
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: /More for/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /New survey/ })).toBeNull();
    expect(screen.getByText(/admin/i)).toBeVisible();
  });
});
