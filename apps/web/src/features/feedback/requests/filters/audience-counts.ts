import type {
  FilterableRequest,
  RequestAudience,
  RequestFilters,
} from "@/features/feedback/requests/filters/request-filters";
import {
  AUDIENCES,
  matchesFilters,
} from "@/features/feedback/requests/filters/request-filters";

/** How many requests each choice would show with the other filters as they are. */
export const audienceCounts = (
  requests: readonly FilterableRequest[],
  filters: RequestFilters,
  viewerId: string | undefined
): Record<RequestAudience, number> => {
  const counts = { customers: 0, everyone: 0, pending: 0, private: 0, team: 0 };
  for (const audience of AUDIENCES) {
    counts[audience] = requests.filter((request) =>
      matchesFilters(request, { ...filters, audience }, viewerId)
    ).length;
  }
  return counts;
};
