import { statusGroup } from "@reflet/backend/convex/organizations/status_definitions";
import type { RequestSort } from "@/features/feedback/requests/filters/request-filters";
import { DEFAULT_SORT } from "@/features/feedback/requests/filters/request-filters";
import type { RequestRow } from "@/features/feedback/workspace/types";

const GROUPS = [
  { id: "waiting", isDone: false, label: "Waiting for a first answer" },
  { id: "decided", isDone: false, label: "Planned and in progress" },
  { id: "answered", isDone: false, label: "Answered, not planned yet" },
  { id: "shipped", isDone: true, label: "Shipped" },
  { id: "closed", isDone: true, label: "Closed" },
] as const;

export type RequestGroupId = (typeof GROUPS)[number]["id"];

export type GroupableRequest = Pick<
  RequestRow,
  | "_id"
  | "commentCount"
  | "createdAt"
  | "isPinned"
  | "isWaiting"
  | "organizationStatus"
  | "status"
  | "voteCount"
>;

export interface RequestGroup<Request extends GroupableRequest> {
  id: RequestGroupId;
  /** Nothing left to do: starts folded. */
  isDone: boolean;
  label: string;
  /** Said next to the label when this group has an order of its own. */
  note?: string;
  requests: Request[];
}

export const groupOf = (request: GroupableRequest): RequestGroupId => {
  const status = request.organizationStatus?.semanticStatus ?? request.status;
  const group = statusGroup(status);
  if (group === "completed") {
    return "shipped";
  }
  if (group === "closed") {
    return "closed";
  }
  if (request.isWaiting) {
    return "waiting";
  }
  return status === "planned" || status === "in_progress"
    ? "decided"
    : "answered";
};

type Compare = (first: GroupableRequest, second: GroupableRequest) => number;

const newestFirst: Compare = (first, second) =>
  second.createdAt - first.createdAt;
const oldestFirst: Compare = (first, second) => newestFirst(second, first);

const COMPARE: Record<RequestSort, Compare> = {
  comments: (first, second) =>
    second.commentCount - first.commentCount || newestFirst(first, second),
  newest: newestFirst,
  oldest: oldestFirst,
  votes: (first, second) =>
    second.voteCount - first.voteCount || newestFirst(first, second),
};

const isPinnedFirst: Compare = (first, second) =>
  Number(second.isPinned ?? false) - Number(first.isPinned ?? false);

/**
 * The people without an answer come first, and whoever waited longest leads,
 * until somebody asks for another order.
 */
const isLongestWaitFirst = (group: RequestGroupId, sort: RequestSort) =>
  group === "waiting" && sort === DEFAULT_SORT;

interface GroupOptions {
  /** Rows that were just moved stay where they were for a moment. */
  held?: ReadonlyMap<string, RequestGroupId>;
  sort: RequestSort;
}

export const groupRequests = <Request extends GroupableRequest>(
  requests: readonly Request[],
  { held, sort }: GroupOptions
): RequestGroup<Request>[] =>
  GROUPS.map(({ id, isDone, label }) => {
    const hasOwnOrder = isLongestWaitFirst(id, sort);
    const compare = hasOwnOrder ? oldestFirst : COMPARE[sort];
    return {
      id,
      isDone,
      label,
      note: hasOwnOrder ? "Longest wait first" : undefined,
      requests: requests
        .filter(
          (request) => (held?.get(request._id) ?? groupOf(request)) === id
        )
        .sort(
          (first, second) =>
            isPinnedFirst(first, second) || compare(first, second)
        ),
    };
  });
