/**
 * @vitest-environment jsdom
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { toId } from "@/lib/convex-helpers";

vi.mock("convex/react", () => ({
  useMutation: () => vi.fn(),
  useQuery: (query: string) => (query === "feedback.resolveId" ? null : []),
}));

vi.mock("@reflet/backend/convex/_generated/api", () => ({
  api: {
    feedback: {
      comments: { create: "comments.create", list: "comments.list" },
      queries: { get: "feedback.get", resolveId: "feedback.resolveId" },
    },
    organizations: { members: { getMembership: "members.getMembership" } },
  },
}));

vi.mock(
  "@/features/feedback/components/feedback-detail/feedback-metadata-bar",
  () => ({ FeedbackMetadataBar: () => null })
);

vi.mock("@/components/ui/tiptap/markdown-renderer", () => ({
  MarkdownRenderer: () => null,
}));

import { PublicFeedbackDetailPage } from "./public-feedback-detail-page";

describe("PublicFeedbackDetailPage", () => {
  it("shows not-found for a mistyped feedback link instead of crashing", () => {
    render(
      <PublicFeedbackDetailPage
        feedbackId="not-a-real-id"
        notFound={<p>Organization not found</p>}
        org={{ _id: toId("organizations", "org_acme") }}
      />
    );

    expect(screen.getByText("Feedback not found")).toBeTruthy();
  });
});
