"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { PortalIdea } from "@reflet/backend/convex/feedback/portal_idea";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useAtom } from "jotai";
import { useState } from "react";
import type {
  IdeaStage,
  IdeasArgs,
  IdeasView,
  IdeaTag,
} from "@/features/portal/ideas/list/ideas-view";
import {
  ideasArgs,
  keepPlaces,
  MAX_IDEAS,
  PAGE_OF_IDEAS,
} from "@/features/portal/ideas/list/ideas-view";
import type { Portal } from "@/features/portal/lib/portal-request";
import { shownIdeasAtom } from "@/store/portal";

type IdeasPage = FunctionReturnType<typeof api.feedback.portal.listIdeas>;

/** What the server read for the address that was opened. */
export interface IdeasSeed {
  args: IdeasArgs;
  ideas: IdeasPage;
  stages: IdeaStage[];
  tags: IdeaTag[];
}

const keyOf = (args: IdeasArgs | undefined): string => JSON.stringify(args);

/** The last answer stays on screen while the next one is on its way. */
const useKept = <Value>(value: Value | undefined): Value | undefined => {
  const [kept, setKept] = useState(value);
  if (value !== undefined && value !== kept) {
    setKept(value);
  }
  return value ?? kept;
};

/** The order somebody is reading, until they ask for another list. */
const useSteadyOrder = (
  listKey: string,
  ideas: readonly PortalIdea[] | undefined
): PortalIdea[] | undefined => {
  const [order, setOrder] = useState<{ ids: string[]; key: string }>({
    ids: [],
    key: "",
  });
  if (!ideas) {
    return;
  }
  const steady = keepPlaces(order.key === listKey ? order.ids : [], ideas);
  const ids = steady.map(({ _id }) => _id);
  if (order.key !== listKey || order.ids.join() !== ids.join()) {
    setOrder({ ids, key: listKey });
  }
  return steady;
};

export function useIdeas(
  { org }: Pick<Portal, "org">,
  view: IdeasView,
  seed: IdeasSeed | null
) {
  const organizationId = org._id;
  const stages =
    useQuery(api.organizations.statuses.list, { organizationId }) ??
    seed?.stages;
  const tags =
    useQuery(api.feedback.tags.list, { organizationId }) ?? seed?.tags;
  const viewKey = `${organizationId}:${JSON.stringify(view)}`;
  const [shown, setShown] = useAtom(shownIdeasAtom);
  const limit = shown[viewKey] ?? PAGE_OF_IDEAS;

  const args =
    stages && tags
      ? ideasArgs(view, { limit, organizationId, stages, tags })
      : undefined;
  const live = useQuery(api.feedback.portal.listIdeas, args ?? "skip");
  const seeded =
    seed && keyOf(seed.args) === keyOf(args) ? seed.ideas : undefined;
  const page = useKept(live ?? seeded);
  const items = useSteadyOrder(viewKey, page?.items);

  return {
    hasMore: page?.hasMore ?? false,
    isAtEnd: limit >= MAX_IDEAS,
    isRefreshing: page !== undefined && live === undefined && !seeded,
    items,
    showMore: () =>
      setShown((current) => ({
        ...current,
        [viewKey]: Math.min(limit + PAGE_OF_IDEAS, MAX_IDEAS),
      })),
    stages: stages ?? [],
    tags: tags ?? [],
    total: page?.total ?? 0,
  };
}
