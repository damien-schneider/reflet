"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";

/** Lets Reflet suggest tags, a priority and an audience for many requests. */
export function useSortRequests(workspaceId: RequestWorkspace["id"]) {
  const start = useMutation(
    api.feedback.auto_tagging_jobs.startBulkAutoTagging
  );
  return async (scope: "all" | "untriaged"): Promise<void> => {
    try {
      await start({ organizationId: workspaceId, scope });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t start sorting. Try again.")
      );
    }
  };
}
