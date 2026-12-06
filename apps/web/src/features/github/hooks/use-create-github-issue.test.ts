import { act, renderHook } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createIssue: vi.fn(),
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock("convex/react", () => ({
  useAction: () => mocks.createIssue,
  useQuery: () => ({ hasRepository: true }),
}));

vi.mock("@reflet/backend/convex/_generated/api", () => ({
  api: {
    integrations: {
      github: {
        client_actions: { createIssueFromFeedback: "createIssueFromFeedback" },
        queries: { getConnectionStatus: "getConnectionStatus" },
      },
    },
  },
}));

vi.mock("@ctrl-ui/react/ui/toast", () => ({ toast: mocks.toast }));

import { useCreateGithubIssue } from "./use-create-github-issue";

describe("useCreateGithubIssue", () => {
  it("tells the admin why GitHub refused, in plain words", async () => {
    const message =
      "No GitHub repository connected. Connect one in the project's GitHub settings.";
    mocks.createIssue.mockRejectedValue(
      new ConvexError({ code: "conflict", message })
    );
    const { result } = renderHook(() =>
      useCreateGithubIssue({
        feedbackId: "feedback-1" as never,
        organizationId: "org-1" as never,
      })
    );

    await act(async () => {
      await result.current.onCreateGithubIssue?.();
    });

    expect(mocks.toast.error).toHaveBeenCalledWith(message);
  });
});
