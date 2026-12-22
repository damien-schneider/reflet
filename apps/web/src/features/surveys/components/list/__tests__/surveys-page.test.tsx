import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  answers,
  forgetAll,
  mutationOf,
} from "@/features/surveys/__tests__/convex-fixture";
import {
  aListItem,
  aSurvey,
} from "@/features/surveys/__tests__/survey-fixture";
import { SurveysPage } from "@/features/surveys/components/list/surveys-page";

vi.mock(
  "convex/react",
  () => import("@/features/surveys/__tests__/convex-fixture")
);
vi.mock(
  "next/navigation",
  () => import("@/features/surveys/__tests__/navigation-fixture")
);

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
  forgetAll();
  answers.set("surveys/queries:list", () => [live, draft]);
  window.history.replaceState(null, "", "/dashboard/acme/surveys");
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
    expect(window.location.search).toBe("?status=draft");
    expect(screen.queryByText("Customer loyalty")).not.toBeInTheDocument();
  });

  it("pauses a survey from its menu", async () => {
    const user = userEvent.setup();
    renderList();
    await user.click(
      screen.getByRole("button", { name: "More for Customer loyalty" })
    );
    await user.click(await screen.findByRole("menuitem", { name: "Pause" }));
    expect(mutationOf("surveys/mutations:updateStatus")).toHaveBeenCalledWith({
      status: "paused",
      surveyId: live._id,
    });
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
