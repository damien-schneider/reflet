"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type {
  RequestDetail,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";

/** Undefined while it loads, null when it is gone or belongs elsewhere. */
export function useRequest(
  param: string,
  workspaceId: RequestWorkspace["id"]
): RequestDetail | null | undefined {
  const id = useQuery(api.feedback.queries.resolveId, { id: param });
  const request = useQuery(api.feedback.queries.get, id ? { id } : "skip");
  if (id === null) {
    return null;
  }
  return request && request.organizationId !== workspaceId ? null : request;
}
