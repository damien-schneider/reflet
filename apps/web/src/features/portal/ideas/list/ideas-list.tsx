"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CaretDownIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { ProductIcon } from "@/components/brand/product-icon";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { EmptyState } from "@/components/state/empty-state";
import { MatchCount } from "@/components/state/match-count";
import { IdeaRow } from "@/features/portal/ideas/list/idea-row";
import { IdeasToolbar } from "@/features/portal/ideas/list/ideas-toolbar";
import {
  isNarrowed,
  PAGE_OF_IDEAS,
} from "@/features/portal/ideas/list/ideas-view";
import type { IdeasSeed } from "@/features/portal/ideas/list/use-ideas";
import { useIdeas } from "@/features/portal/ideas/list/use-ideas";
import {
  useIdeasView,
  WHOLE_LIST,
} from "@/features/portal/ideas/list/use-ideas-view";
import type { Portal } from "@/features/portal/lib/portal-request";
import { countOf } from "@/lib/count-words";

function NoIdeas({
  isFiltered,
  name,
  onClear,
}: {
  isFiltered: boolean;
  name: string;
  onClear: () => void;
}) {
  return isFiltered ? (
    <EmptyState
      action={
        <Button onClick={onClear} variant="surface">
          Show all ideas
        </Button>
      }
      description="Try other words, or post it as a new idea above."
      icon={<MagnifyingGlassIcon aria-hidden="true" />}
      title="No idea matches"
    />
  ) : (
    <EmptyState
      description={`Write down what would make ${name} better for you. Others can vote for it here.`}
      icon={<ProductIcon name="feedback" />}
      title="The first idea can be yours"
    />
  );
}

function MoreIdeas({
  isAtEnd,
  left,
  onMore,
}: {
  isAtEnd: boolean;
  left: number;
  onMore: () => void;
}) {
  if (isAtEnd) {
    return (
      <Text as="p" className="mt-3 self-center" size="label" tone="muted">
        {left} more. Search or filter to find them.
      </Text>
    );
  }
  const next = Math.min(left, PAGE_OF_IDEAS);
  return (
    <Button className="self-center" onClick={onMore} size="lg" variant="quiet">
      Show {countOf(next, "more idea")}
      <CaretDownIcon aria-hidden="true" />
    </Button>
  );
}

export function IdeasList({
  portal,
  seed,
}: {
  portal: Portal;
  seed: IdeasSeed | null;
}) {
  const [view, change] = useIdeasView();
  const ideas = useIdeas(portal, view, seed);
  const { items } = ideas;
  const isFiltered = isNarrowed(view);
  const hasToolbar = isFiltered || items === undefined || items.length > 0;
  return (
    <section aria-label="Ideas" className="flex flex-col gap-2">
      {hasToolbar ? (
        <IdeasToolbar
          onChange={change}
          stages={ideas.stages}
          tags={ideas.tags}
          view={view}
        />
      ) : null}
      <MatchCount
        count={items && isFiltered ? ideas.total : null}
        noun="idea"
      />
      {items === undefined ? (
        <ListSkeleton label="Loading ideas" rows={5} shape="request" />
      ) : null}
      {items?.length === 0 ? (
        <NoIdeas
          isFiltered={isFiltered}
          name={portal.org.name}
          onClear={() => change(WHOLE_LIST)}
        />
      ) : null}
      {items && items.length > 0 ? (
        <ul
          aria-busy={ideas.isRefreshing}
          className={cn(
            "flex flex-col transition-opacity duration-(--duration-fast) sm:px-5.5",
            ideas.isRefreshing && "opacity-60"
          )}
        >
          {items.map((idea) => (
            <IdeaRow
              href={portal.links.idea(idea._id)}
              idea={idea}
              key={idea._id}
            />
          ))}
        </ul>
      ) : null}
      {items && ideas.hasMore ? (
        <MoreIdeas
          isAtEnd={ideas.isAtEnd}
          left={ideas.total - items.length}
          onMore={ideas.showMore}
        />
      ) : null}
    </section>
  );
}
