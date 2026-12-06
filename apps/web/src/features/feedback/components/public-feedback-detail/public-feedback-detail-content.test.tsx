/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { toId } from "@/lib/convex-helpers";

const mockGuard = vi.fn();
let feedbackResult: unknown;

vi.mock("convex/react", () => ({
  useMutation: () => vi.fn(),
  useQuery: (query: string) =>
    query === "feedback.queries.get" ? feedbackResult : [],
}));

vi.mock("@reflet/backend/convex/_generated/api", () => ({
  api: {
    feedback: {
      comments: { create: "comments.create", list: "comments.list" },
      queries: { get: "feedback.queries.get" },
    },
  },
}));

vi.mock("@/hooks/use-auth-guard", () => ({
  useAuthGuard: () => ({ guard: mockGuard, isAuthenticated: false }),
}));

vi.mock(
  "@/features/feedback/components/feedback-detail/feedback-metadata-bar",
  () => ({ FeedbackMetadataBar: () => <div data-testid="metadata-bar" /> })
);

vi.mock("@/components/ui/tiptap/markdown-renderer", () => ({
  MarkdownRenderer: ({ content }: { content: string }) => <p>{content}</p>,
}));

import { PublicFeedbackDetailContent } from "./public-feedback-detail-content";

const ORG_ID = toId("organizations", "org_acme");
const FEEDBACK_ID = toId("feedback", "fb_1");

const feedbackFrom = (organizationId: string) => ({
  _id: FEEDBACK_ID,
  commentCount: 0,
  createdAt: Date.now(),
  description: "Let us switch themes",
  organizationId,
  title: "Dark mode",
});

afterEach(() => {
  cleanup();
  mockGuard.mockReset();
});

describe("PublicFeedbackDetailContent", () => {
  it("does not show another organization's feedback under this board", () => {
    feedbackResult = feedbackFrom("org_other");
    render(
      <PublicFeedbackDetailContent
        feedbackId={FEEDBACK_ID}
        isAdmin={false}
        organizationId={ORG_ID}
      />
    );

    expect(screen.getByText("Feedback not found")).toBeTruthy();
    expect(screen.queryByText("Dark mode")).toBeNull();
  });

  it("asks a signed-out visitor to sign in before commenting", async () => {
    feedbackResult = feedbackFrom(ORG_ID);
    render(
      <PublicFeedbackDetailContent
        feedbackId={FEEDBACK_ID}
        isAdmin={false}
        organizationId={ORG_ID}
      />
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Dark mode" })
    ).toBeTruthy();
    await userEvent.click(
      screen.getByRole("button", { name: "Sign in to leave a comment" })
    );
    expect(mockGuard).toHaveBeenCalledTimes(1);
  });
});
