import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import { isFinishedStatus } from "../status_utils";

export const requestSort = v.union(
  v.literal("votes"),
  v.literal("newest"),
  v.literal("oldest"),
  v.literal("comments")
);

export type RequestSort = Infer<typeof requestSort>;

export interface RowFilter {
  hideCompleted?: boolean;
  limit?: number;
  search?: string;
  sortBy?: RequestSort;
  statusIds?: Id<"organizationStatuses">[];
  tagIds?: Id<"tags">[];
}

type Compare = (a: Doc<"feedback">, b: Doc<"feedback">) => number;

const COMPARE: Record<RequestSort, Compare> = {
  comments: (a, b) => b.commentCount - a.commentCount,
  newest: (a, b) => b.createdAt - a.createdAt,
  oldest: (a, b) => a.createdAt - b.createdAt,
  votes: (a, b) => b.voteCount - a.voteCount,
};

const matchesText = (feedback: Doc<"feedback">, text: string): boolean =>
  feedback.title.toLowerCase().includes(text) ||
  feedback.description.toLowerCase().includes(text);

/** The requests a list shows, in its order, pinned ones first. */
export function chooseRows(
  requests: Doc<"feedback">[],
  filter: RowFilter,
  hasTag: (feedbackId: Id<"feedback">, tagIds: ReadonlySet<string>) => boolean
): Doc<"feedback">[] {
  const statusIds = new Set<string>(filter.statusIds);
  const tagIds = new Set<string>(filter.tagIds);
  const text = filter.search?.toLowerCase();
  const compare = COMPARE[filter.sortBy ?? "votes"];
  return requests
    .filter((request) => {
      const { organizationStatusId: statusId } = request;
      return (
        (statusIds.size === 0 ||
          (statusId !== undefined && statusIds.has(statusId))) &&
        !(filter.hideCompleted && isFinishedStatus(request.status)) &&
        (tagIds.size === 0 || hasTag(request._id, tagIds)) &&
        !(text && !matchesText(request, text))
      );
    })
    .sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || compare(a, b));
}
