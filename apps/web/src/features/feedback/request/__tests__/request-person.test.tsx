import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { answerRequest } from "@/features/feedback/request/__tests__/open-request";
import { RequestPage } from "@/features/feedback/request/request-page";
import { ReviewPage } from "@/features/feedback/review/review-page";
import { pending } from "@/features/feedback/testing/pending";
import { detail } from "@/features/feedback/testing/requests";
import { toId } from "@/lib/convex-helpers";
import { answer, answerPart, resetConvex } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));

const NOTHING = { count: 0, hasMore: false, latest: [] };
const ADA = {
  appFields: [],
  conversations: NOTHING,
  email: "ada@halcyon.example",
  isTeammate: true,
  kind: "portal",
  name: "Ada Okafor",
  requests: NOTHING,
  seen: null,
  votes: NOTHING,
} as const;

const requestPage = (param: string) => (
  <RequestPage requestParam={param} slug="acme" />
);

const openProfile = async () => {
  await userEvent.click(
    screen.getByRole("button", { name: "About Ada Okafor" })
  );
  await userEvent.click(
    await screen.findByRole("button", { name: "Open profile" })
  );
  return await screen.findByRole("dialog", { name: "Profile" });
};

const profile = () => screen.queryByRole("dialog", { name: "Profile" });

beforeAll(pretendLayout);
beforeEach(() => {
  resetConvex();
  window.sessionStorage.clear();
  visit("/dashboard/acme/feedback/dark");
  answerRequest();
  answer(api.feedback.queries.get, ({ id }) =>
    detail({ _id: id, title: `Request ${id}` })
  );
  answerPart(api.people.profile.get, ADA);
});

describe("the profile of who asked", () => {
  it("closes with its button and opens again", async () => {
    render(requestPage("dark"));
    await openProfile();
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(profile()).not.toBeInTheDocument());
    expect(await openProfile()).toBeVisible();
  });

  it("makes way for a request in it, also the one that is open", async () => {
    answerPart(api.people.profile.get, {
      ...ADA,
      requests: {
        count: 1,
        hasMore: false,
        latest: [
          {
            createdAt: 0,
            id: toId("feedback", "dark"),
            stage: null,
            status: "open",
            title: "Dark theme for reports",
          },
        ],
      },
    });
    render(requestPage("dark"));
    const sheet = within(await openProfile());
    await userEvent.click(
      sheet.getByRole("link", { name: /Dark theme for reports/ })
    );
    await waitFor(() => expect(profile()).not.toBeInTheDocument());
  });

  it("does not come along to another request", async () => {
    const page = render(requestPage("dark"));
    await openProfile();
    page.rerender(requestPage("night"));
    expect(
      screen.getByRole("heading", { level: 1, name: "Request night" })
    ).toBeInTheDocument();
    expect(profile()).not.toBeInTheDocument();
  });

  it("is not waiting on the next page after the browser went back", async () => {
    const page = render(requestPage("dark"));
    await openProfile();
    page.unmount();
    render(requestPage("night"));
    expect(profile()).not.toBeInTheDocument();
  });

  it("opens over the review too, and stays there", async () => {
    answer(api.feedback.review.listPendingReview, {
      canApprove: true,
      items: [pending("dark"), pending("export")],
    });
    visit("/dashboard/acme/feedback/review");
    const review = render(<ReviewPage slug="acme" />);
    expect(await openProfile()).toBeVisible();
    review.unmount();
    answer(api.feedback.queries.resolveId, toId("feedback", "night"));
    render(requestPage("night"));
    expect(profile()).not.toBeInTheDocument();
  });
});
