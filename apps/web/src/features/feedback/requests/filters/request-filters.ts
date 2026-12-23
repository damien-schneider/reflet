import { publicationState } from "@reflet/backend/convex/feedback/property_values";
import type { RequestRow } from "@/features/feedback/workspace/types";

export const AUDIENCES = [
  "everyone",
  "customers",
  "team",
  "private",
  "pending",
] as const;

/** Whose requests: from customers, written by the team, hidden, held back. */
export type RequestAudience = (typeof AUDIENCES)[number];

const SORTS = ["waiting", "votes", "newest", "oldest", "comments"] as const;

export type RequestSort = (typeof SORTS)[number];

export const DEFAULT_SORT: RequestSort = "waiting";

export const OWNER_ME = "me";
export const OWNER_NONE = "none";

/** What the address says about the list. */
export interface RequestFilters {
  audience: RequestAudience;
  /** `me`, `none`, a member's user id, or null for anybody. */
  owner: string | null;
  query: string;
  /** Shipped and closed requests start open instead of folded away. */
  showsDone: boolean;
  sort: RequestSort;
  stageIds: string[];
  tagIds: string[];
}

export const NO_FILTERS: RequestFilters = {
  audience: "everyone",
  owner: null,
  query: "",
  showsDone: false,
  sort: DEFAULT_SORT,
  stageIds: [],
  tagIds: [],
};

const oneOf = <Value extends string>(
  values: readonly Value[],
  text: string | null,
  fallback: Value
): Value => values.find((value) => value === text) ?? fallback;

const idsIn = (text: string | null): string[] =>
  (text ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

/** Links from before the redesign carry one tag in `tag`. */
export const readFilters = (params: URLSearchParams): RequestFilters => ({
  audience: oneOf(AUDIENCES, params.get("audience"), "everyone"),
  owner: params.get("assignee") || null,
  query: params.get("q") ?? "",
  showsDone: params.get("hide_completed") === "0",
  sort: oneOf(SORTS, params.get("sort"), DEFAULT_SORT),
  stageIds: idsIn(params.get("status")),
  tagIds: idsIn(params.get("tags") ?? params.get("tag")),
});

/** Writes the filters over an address and leaves its other parameters alone. */
export const writeFilters = (
  current: URLSearchParams,
  filters: RequestFilters
): URLSearchParams => {
  const params = new URLSearchParams(current);
  const written: Record<string, string> = {
    assignee: filters.owner ?? "",
    audience: filters.audience === "everyone" ? "" : filters.audience,
    hide_completed: filters.showsDone ? "0" : "",
    q: filters.query,
    sort: filters.sort === DEFAULT_SORT ? "" : filters.sort,
    status: filters.stageIds.join(","),
    tag: "",
    tags: filters.tagIds.join(","),
  };
  for (const [name, value] of Object.entries(written)) {
    if (value) {
      params.set(name, value);
    } else {
      params.delete(name);
    }
  }
  return params;
};

export type FilterableRequest = Pick<
  RequestRow,
  | "assigneeId"
  | "author"
  | "description"
  | "isApproved"
  | "isInternal"
  | "organizationStatusId"
  | "publicationRejectedAt"
  | "tags"
  | "title"
>;

const IS_IN_AUDIENCE: Record<
  RequestAudience,
  (request: FilterableRequest) => boolean
> = {
  customers: ({ author }) =>
    author.kind === "customer" || author.kind === "visitor",
  everyone: () => true,
  pending: (request) => publicationState(request) === "pending",
  private: ({ isInternal }) => isInternal === true,
  team: ({ author }) => author.kind === "team" || author.kind === "cli",
};

const isOwnedAs = (
  { assigneeId }: FilterableRequest,
  owner: string,
  viewerId: string | undefined
): boolean => {
  if (owner === OWNER_NONE) {
    return assigneeId === undefined;
  }
  return assigneeId === (owner === OWNER_ME ? viewerId : owner);
};

const mentions = (
  request: FilterableRequest,
  words: readonly string[]
): boolean => {
  const text = [
    request.title,
    request.description,
    request.author.name,
    request.author.email,
    request.author.company,
  ]
    .join(" ")
    .toLowerCase();
  return words.every((word) => text.includes(word));
};

/** Reads the filters once, then says of each request whether it stays. */
export const requestMatcher = (
  filters: Omit<RequestFilters, "sort" | "showsDone">,
  viewerId: string | undefined
): ((request: FilterableRequest) => boolean) => {
  const { audience, owner } = filters;
  const stageIds = new Set(filters.stageIds);
  const tagIds = new Set(filters.tagIds);
  const words = filters.query.toLowerCase().split(" ").filter(Boolean);
  return (request) =>
    IS_IN_AUDIENCE[audience](request) &&
    (owner === null || isOwnedAs(request, owner, viewerId)) &&
    (stageIds.size === 0 || stageIds.has(request.organizationStatusId ?? "")) &&
    (tagIds.size === 0 || request.tags.some(({ _id }) => tagIds.has(_id))) &&
    mentions(request, words);
};

/** The list is narrower than "everything", so an empty one is a miss. */
export const isNarrowed = ({
  audience,
  owner,
  query,
  stageIds,
  tagIds,
}: RequestFilters): boolean =>
  audience !== "everyone" ||
  owner !== null ||
  query.trim() !== "" ||
  stageIds.length > 0 ||
  tagIds.length > 0;
