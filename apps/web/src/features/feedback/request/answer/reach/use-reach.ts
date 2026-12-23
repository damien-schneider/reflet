"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import type { RequestId } from "@/features/feedback/workspace/types";
import { useSideQuery } from "@/hooks/use-side-query";

export type RequestReach = NonNullable<
  FunctionReturnType<typeof api.notifications.reach.forRequest>
>;

/**
 * Who hears what about a request, by the same rules as the senders. Undefined
 * while it loads, null when there is nothing to say.
 */
export const useReach = (feedbackId: RequestId | null) => {
  const { data, hasFailed } = useSideQuery(
    api.notifications.reach.forRequest,
    feedbackId ? { feedbackId } : "skip"
  );
  return hasFailed ? null : data;
};
