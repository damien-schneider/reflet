"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type { FunctionArgs } from "convex/server";
import type { RequestId } from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";

const update = api.feedback.triage_actions.updateAnalysis;

export type DetailsChange = Omit<FunctionArgs<typeof update>, "feedbackId">;

/** Priority, effort, due day and clarity. Admins only, like on the server. */
export function useChangeDetails(feedbackId: RequestId) {
  const save = useMutation(update).withOptimisticUpdate((store, change) => {
    const args = { id: change.feedbackId };
    const request = store.getQuery(api.feedback.queries.get, args);
    if (request) {
      store.setQuery(api.feedback.queries.get, args, {
        ...request,
        complexity: change.clearComplexity
          ? undefined
          : (change.complexity ?? request.complexity),
        deadline: change.clearDeadline
          ? undefined
          : (change.deadline ?? request.deadline),
        priority: change.clearPriority
          ? undefined
          : (change.priority ?? request.priority),
      });
    }
  });
  return async (change: DetailsChange) => {
    try {
      await save({ ...change, feedbackId });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t save the details. Try again.")
      );
    }
  };
}
