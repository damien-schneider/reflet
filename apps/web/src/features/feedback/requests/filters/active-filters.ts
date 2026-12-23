import type { ActiveFilter } from "@/components/list/list-controls";
import type { RequestFilters } from "@/features/feedback/requests/filters/request-filters";
import {
  OWNER_ME,
  OWNER_NONE,
} from "@/features/feedback/requests/filters/request-filters";

interface Named {
  _id: string;
  name: string;
}

interface FilterNames {
  /** By user id. */
  ownerNames: ReadonlyMap<string, string>;
  stages: readonly Named[];
  tags: readonly Named[];
}

const nameIn = (list: readonly Named[], id: string, gone: string): string =>
  list.find((item) => item._id === id)?.name ?? gone;

const ownerLabel = (
  owner: string,
  ownerNames: FilterNames["ownerNames"]
): string => {
  if (owner === OWNER_ME) {
    return "Assigned to me";
  }
  return owner === OWNER_NONE
    ? "No owner"
    : `Owner: ${ownerNames.get(owner) ?? "somebody who left"}`;
};

const without = (ids: readonly string[], id: string) =>
  ids.filter((candidate) => candidate !== id);

/** Each choice from the filter menu, as a pill people can take off. */
export const activeFilters = (
  filters: RequestFilters,
  names: FilterNames,
  update: (change: Partial<RequestFilters>) => void
): ActiveFilter[] => {
  const { owner, stageIds, tagIds } = filters;
  return [
    ...stageIds.map((id) => ({
      id: `stage:${id}`,
      label: nameIn(names.stages, id, "A stage that is gone"),
      onRemove: () => update({ stageIds: without(stageIds, id) }),
    })),
    ...tagIds.map((id) => ({
      id: `tag:${id}`,
      label: nameIn(names.tags, id, "A tag that is gone"),
      onRemove: () => update({ tagIds: without(tagIds, id) }),
    })),
    ...(owner === null
      ? []
      : [
          {
            id: "owner",
            label: ownerLabel(owner, names.ownerNames),
            onRemove: () => update({ owner: null }),
          },
        ]),
  ];
};
