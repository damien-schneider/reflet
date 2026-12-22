"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type {
  RequestRow,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

/** The server hands over this many at once, the most wanted first. */
const MOST_ROWS = 1000;
const SEARCH_DELAY_MS = 250;

/**
 * Every request, kept in the browser so that filters answer at once. Only a
 * workspace with more than that asks the server to search the rest.
 */
export function useWorkspaceRequests(
  organizationId: RequestWorkspace["id"],
  query: string
): RequestRow[] | undefined {
  const search = useDebouncedValue(query.trim(), SEARCH_DELAY_MS);
  const rows = useQuery(api.feedback.list.listByOrganization, {
    organizationId,
  });
  const needsServer = search !== "" && (rows?.length ?? 0) >= MOST_ROWS;
  const found = useQuery(
    api.feedback.list.listByOrganization,
    needsServer ? { organizationId, search } : "skip"
  );
  if (!(rows && found)) {
    return rows;
  }
  const known = new Set(rows.map(({ _id }) => _id));
  return [...rows, ...found.filter(({ _id }) => !known.has(_id))];
}
