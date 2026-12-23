import type { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { FunctionArgs, FunctionReturnType } from "convex/server";

export type IdeaStage = FunctionReturnType<
  typeof api.organizations.statuses.list
>[number];
export type IdeaTag = FunctionReturnType<typeof api.feedback.tags.list>[number];
export type IdeasArgs = FunctionArgs<typeof api.feedback.portal.listIdeas>;
export type IdeaSort = NonNullable<IdeasArgs["sort"]>;

export const PAGE_OF_IDEAS = 20;
export const MAX_IDEAS = 200;

export const SORTS = [
  { label: "Most voted", value: "top" },
  { label: "Trending", value: "trending" },
  { label: "Newest", value: "new" },
] as const satisfies readonly { label: string; value: IdeaSort }[];

/** Links from before the redesign carry these names. */
const OLD_SORTS: Readonly<Record<string, IdeaSort>> = {
  newest: "new",
  votes: "top",
};

/** What the address says about the list, so any view of it can be sent. */
export interface IdeasView {
  hidesFinished: boolean;
  search: string;
  sort: IdeaSort;
  statusIds: readonly string[];
  tagIds: readonly string[];
}

const idsIn = (value: string | null): string[] => [
  ...new Set(value?.split(",").filter(Boolean) ?? []),
];

const sortIn = (value: string | null): IdeaSort =>
  SORTS.find((sort) => sort.value === value)?.value ??
  OLD_SORTS[value ?? ""] ??
  "top";

export const readIdeasView = (
  params: Pick<URLSearchParams, "get">
): IdeasView => ({
  hidesFinished: params.get("hide_completed") === "1",
  search: params.get("q") ?? "",
  sort: sortIn(params.get("sort")),
  statusIds: idsIn(params.get("status")),
  tagIds: [
    ...new Set([...idsIn(params.get("tags")), ...idsIn(params.get("tag"))]),
  ],
});

export const isNarrowed = (view: IdeasView): boolean =>
  view.search.trim() !== "" ||
  view.hidesFinished ||
  view.statusIds.length > 0 ||
  view.tagIds.length > 0;

const isFinished = ({ semanticStatus }: IdeaStage): boolean =>
  semanticStatus === "completed" || semanticStatus === "closed";

interface Choices {
  limit?: number;
  organizationId: Id<"organizations">;
  stages: readonly IdeaStage[];
  tags: readonly IdeaTag[];
}

/** An address may name a stage or a tag that is gone. Those are left out. */
export const chosenOf = <Choice extends { _id: string }>(
  choices: readonly Choice[],
  ids: readonly string[]
): Choice[] => {
  const chosen = new Set(ids);
  return choices.filter(({ _id }) => chosen.has(_id));
};

export const ideasArgs = (
  view: IdeasView,
  { limit = PAGE_OF_IDEAS, organizationId, stages, tags }: Choices
): IdeasArgs => {
  const chosen = chosenOf(stages, view.statusIds);
  const shown =
    chosen.length === 0 && view.hidesFinished
      ? stages.filter((stage) => !isFinished(stage))
      : chosen;
  const tagIds = chosenOf(tags, view.tagIds).map(({ _id }) => _id);
  const search = view.search.trim();
  return {
    limit,
    organizationId,
    sort: view.sort,
    ...(search === "" ? {} : { search }),
    ...(shown.length === 0
      ? {}
      : { statusIds: shown.map((stage) => stage._id) }),
    ...(tagIds.length === 0 ? {} : { tagIds }),
  };
};

/** A vote may lift a row in the ranking. Rows on screen stay where they are. */
export const keepPlaces = <Idea extends { _id: string }>(
  shownIds: readonly string[],
  ideas: readonly Idea[]
): Idea[] => {
  const places = new Map(shownIds.map((id, index) => [id, index]));
  const known = ideas
    .filter(({ _id }) => places.has(_id))
    .toSorted((a, b) => (places.get(a._id) ?? 0) - (places.get(b._id) ?? 0));
  let next = 0;
  return ideas.map((idea) => {
    if (!places.has(idea._id)) {
      return idea;
    }
    const kept = known[next] ?? idea;
    next += 1;
    return kept;
  });
};
