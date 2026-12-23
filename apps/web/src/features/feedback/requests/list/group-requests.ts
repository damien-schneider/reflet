import { statusGroup } from "@reflet/backend/convex/organizations/status_definitions";
import type { RequestSort } from "@/features/feedback/requests/filters/request-filters";
import type { RequestRow } from "@/features/feedback/workspace/types";

const GROUPS = [
  { id: "waiting", isDone: false, label: "Waiting for a first answer" },
  { id: "decided", isDone: false, label: "Planned and in progress" },
  { id: "answered", isDone: false, label: "Not planned yet" },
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

const COMPARE: Record<Exclude<RequestSort, "waiting">, Compare> = {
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
 * Whoever waited longest for an answer leads, and the most wanted requests lead
 * everywhere else. Any other order that somebody picks counts in every group.
 */
const orderIn = (
  group: RequestGroupId,
  sort: RequestSort
): { compare: Compare; note?: string } => {
  if (sort !== "waiting") {
    return { compare: COMPARE[sort] };
  }
  return group === "waiting"
    ? { compare: oldestFirst, note: "Longest wait first" }
    : { compare: COMPARE.votes };
};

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
    const { compare, note } = orderIn(id, sort);
    return {
      id,
      isDone,
      label,
      note,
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
