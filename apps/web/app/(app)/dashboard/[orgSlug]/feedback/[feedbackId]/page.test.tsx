import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { toId } from "@/lib/convex-helpers";

vi.mock(
  "@/features/feedback/components/feedback-detail/feedback-metadata-bar",
  () => ({ FeedbackMetadataBar: () => null })
);
vi.mock(
  "@/features/feedback/components/feedback-detail/feedback-detail-drawer",
  () => ({ FeedbackDetailSections: () => null })
);

const feedbackId = toId("feedback", "js7cqbnxcv3zrgt3jj0ef3gnt17zcz79");

const mockFeedback = {
  _id: feedbackId,
  commentCount: 2,
  createdAt: Date.now() - 86_400_000,
  description: "Test feedback description",
  isPinned: false,
  organizationId: toId("organizations", "org-1"),
  title: "Test Feedback Title",
  voteCount: 5,
};

const mockOrg = {
  _id: toId("organizations", "org-1"),
  name: "My Organization",
  role: "member" as const,
  slug: "my-organization",
};

const mockUseQuery = vi.fn();
const mockUseAction = vi.fn(() => vi.fn());

vi.mock("convex/react", () => ({
  useAction: () => mockUseAction(),
  useMutation: () => vi.fn(),
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
}));

vi.mock("@ctrl-ui/react/ui/toast", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock("@reflet/backend/convex/_generated/api", () => ({
  api: {
    feedback: { queries: { get: "feedback.get" } },
    integrations: {
      github: {
        client_actions: {
          createIssueFromFeedback: "github.createIssueFromFeedback",
        },
        queries: { getConnectionStatus: "github.getConnectionStatus" },
      },
    },
    organizations: { queries: { getBySlug: "organizations.getBySlug" } },
  },
}));

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof React>("react");
  return {
    ...actual,
    use: () => ({ feedbackId, orgSlug: "my-organization" }),
  };
});

vi.mock("next/link", () => ({
  default: ({
    children,
    className,
    href,
  }: {
    children: React.ReactNode;
    className?: string;
    href: string;
  }) => (
    <a className={className} href={href}>
      {children}
    </a>
  ),
}));

import FeedbackDetailPage from "./page";

const params = Promise.resolve({ feedbackId, orgSlug: "my-organization" });

const respondWith =
  (overrides: Record<string, unknown>) => (queryFn: unknown, args: unknown) => {
    if (args === "skip") {
      return;
    }
    const responses: Record<string, unknown> = {
      "feedback.get": mockFeedback,
      "github.getConnectionStatus": { hasRepository: true },
      "organizations.getBySlug": mockOrg,
      ...overrides,
    };
    return responses[String(queryFn)];
  };

afterEach(() => {
  vi.clearAllMocks();
});

describe("FeedbackDetailPage", () => {
  it("names the page after the feedback and links back to the board", async () => {
    mockUseQuery.mockImplementation(respondWith({}));

    render(<FeedbackDetailPage params={params} />);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Test Feedback Title",
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to feedback" })
    ).toHaveAttribute("href", "/dashboard/my-organization");
  });

  it("shows when the feedback is pinned", async () => {
    mockUseQuery.mockImplementation(
      respondWith({ "feedback.get": { ...mockFeedback, isPinned: true } })
    );

    render(<FeedbackDetailPage params={params} />);

    expect(await screen.findByText("Pinned")).toBeInTheDocument();
  });

  it("explains a missing feedback and offers a way back", async () => {
    mockUseQuery.mockImplementation(respondWith({ "feedback.get": null }));

    render(<FeedbackDetailPage params={params} />);

    expect(
      await screen.findByRole("heading", { name: "Feedback not found" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to feedback" })
    ).toHaveAttribute("href", "/dashboard/my-organization");
  });

  it("shows organization not found when the org is missing", async () => {
    mockUseQuery.mockImplementation(
      respondWith({ "organizations.getBySlug": null })
    );

    render(<FeedbackDetailPage params={params} />);

    expect(
      await screen.findByRole("heading", { name: "Organization not found" })
    ).toBeInTheDocument();
  });
});

describe("FeedbackDetailPage GitHub issue", () => {
  const asAdmin = { "organizations.getBySlug": { ...mockOrg, role: "admin" } };

  it("links the GitHub issue once the feedback is promoted", async () => {
    mockUseQuery.mockImplementation(
      respondWith({
        ...asAdmin,
        "feedback.get": {
          ...mockFeedback,
          githubHtmlUrl: "https://github.com/acme/app/issues/42",
          githubIssueNumber: 42,
        },
      })
    );

    render(<FeedbackDetailPage params={params} />);

    expect(
      await screen.findByRole("link", { name: "GitHub issue #42" })
    ).toHaveAttribute("href", "https://github.com/acme/app/issues/42");
    expect(screen.queryByText("Send to GitHub")).toBeNull();
  });

  it("lets admins with a repository send unlinked feedback to GitHub", async () => {
    const createIssue = vi.fn(async () => ({ htmlUrl: "u", issueNumber: 7 }));
    mockUseAction.mockReturnValue(createIssue);
    mockUseQuery.mockImplementation(respondWith(asAdmin));

    render(<FeedbackDetailPage params={params} />);

    fireEvent.click(await screen.findByText("Send to GitHub"));
    await waitFor(() => {
      expect(createIssue).toHaveBeenCalledWith({ feedbackId });
    });
  });

  it("hides the GitHub action from members and without a repository", async () => {
    mockUseQuery.mockImplementation(respondWith({}));
    const { unmount } = render(<FeedbackDetailPage params={params} />);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByText("Send to GitHub")).toBeNull();
    unmount();

    mockUseQuery.mockImplementation(
      respondWith({
        ...asAdmin,
        "github.getConnectionStatus": { hasRepository: false },
      })
    );
    render(<FeedbackDetailPage params={params} />);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByText("Send to GitHub")).toBeNull();
  });
});
