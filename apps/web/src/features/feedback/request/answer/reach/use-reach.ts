"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import type { RequestId } from "@/features/feedback/workspace/types";

export type RequestReach = NonNullable<
  FunctionReturnType<typeof api.notifications.reach.forRequest>
>;

/** Who hears what about a request, by the same rules as the senders. */
export const useReach = (feedbackId: RequestId) =>
  useQuery(api.notifications.reach.forRequest, { feedbackId });
