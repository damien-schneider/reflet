import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { OpenConversation } from "@/features/inbox/components/conversation/open-conversation";
import {
  inboxConversation,
  testId,
} from "@/features/inbox/lib/__tests__/inbox.fixtures";
import { resetConvex } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const renderConversation = () =>
  render(
    <OpenConversation
      actions={{
        assign: vi.fn(),
        close: vi.fn(),
        copyLink: vi.fn(),
        markUnread: vi.fn(),
        reopen: vi.fn(),
      }}
      conversation={inboxConversation("shipped", {
        linkedRequest: {
          hasVoted: false,
          id: testId("feedback", "dark-mode"),
          isPublic: true,
          stage: null,
          status: "completed",
          title: "Dark mode",
          voteCount: 3,
        },
        user: { email: "sofia@northwind.com", name: "Sofia Klein" },
      })}
      messages={[]}
      notes={[]}
      onOpenProfile={vi.fn()}
      profileHref="/dashboard/acme/inbox"
      team={{
        members: [],
        organization: {
          _id: testId("organizations", "org"),
          name: "Acme",
          slug: "acme",
        },
        viewerId: "ada",
      }}
    />
  );

beforeEach(() => {
  window.sessionStorage.clear();
  resetConvex();
  pretendLayout();
});

it("shows the good news it wrote, also when a note was open", async () => {
  renderConversation();
  await userEvent.click(screen.getByRole("button", { name: "Note" }));
  await userEvent.type(
    screen.getByRole("textbox", { name: "Team note" }),
    "Ask Theo"
  );
  await userEvent.click(screen.getByRole("button", { name: /^Tell/ }));
  expect(screen.getByRole("textbox", { name: "Reply" })).toHaveValue(
    "Good news: “Dark mode” is live in Acme. Thanks for telling us about it."
  );
});
