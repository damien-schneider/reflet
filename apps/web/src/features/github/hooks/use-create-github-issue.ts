"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { readApiError } from "@reflet/backend/convex/shared/api_errors";
import { useAction } from "convex/react";
import { ConvexError } from "convex/values";
import { useState } from "react";
import { githubErrorMessage } from "@/features/github/lib/github-settings-errors";
import { useSideQuery } from "@/hooks/use-side-query";

const CREATE_ISSUE_FAILED = "Couldn’t create the GitHub issue. Try again.";

function createIssueErrorMessage(error: unknown): string {
  const apiError =
    error instanceof ConvexError ? readApiError(error.data) : undefined;
  return apiError?.message ?? githubErrorMessage(error, CREATE_ISSUE_FAILED);
}

interface UseCreateGithubIssueArgs {
  feedbackId: Id<"feedback">;
  organizationId: Id<"organizations"> | undefined;
}

export function useCreateGithubIssue({
  feedbackId,
  organizationId,
}: UseCreateGithubIssueArgs) {
  const { data: connection } = useSideQuery(
    api.integrations.github.queries.getConnectionStatus,
    organizationId ? { organizationId } : "skip"
  );
  const createIssue = useAction(
    api.integrations.github.client_actions.createIssueFromFeedback
  );
  const [isCreatingGithubIssue, setIsCreatingGithubIssue] = useState(false);

  const createGithubIssue = async () => {
    setIsCreatingGithubIssue(true);
    try {
      const issue = await createIssue({ feedbackId });
      toast.success(`GitHub issue #${issue.issueNumber} created`);
    } catch (error) {
      toast.error(createIssueErrorMessage(error));
    }
    setIsCreatingGithubIssue(false);
  };

  return {
    isCreatingGithubIssue,
    onCreateGithubIssue: connection?.hasRepository
      ? createGithubIssue
      : undefined,
  };
}
