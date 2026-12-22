import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { act, renderHook } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { toId } from "@/lib/convex-helpers";
import { answerPart, refuse, resetConvex } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("@ctrl-ui/react/ui/toast", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

import { useCreateGithubIssue } from "./use-create-github-issue";

const { client_actions, queries } = api.integrations.github;

beforeEach(resetConvex);

describe("useCreateGithubIssue", () => {
  it("tells the admin why GitHub refused, in plain words", async () => {
    const message =
      "No GitHub repository connected. Connect one in the project’s GitHub settings.";
    answerPart(queries.getConnectionStatus, { hasRepository: true });
    refuse(
      client_actions.createIssueFromFeedback,
      new ConvexError({ code: "conflict", message })
    );
    const { result } = renderHook(() =>
      useCreateGithubIssue({
        feedbackId: toId("feedback", "feedback-1"),
        organizationId: toId("organizations", "org-1"),
      })
    );

    await act(async () => {
      await result.current.onCreateGithubIssue?.();
    });

    expect(toast.error).toHaveBeenCalledWith(message);
  });
});
