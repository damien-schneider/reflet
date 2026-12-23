"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { DropdownMenuItem } from "@ctrl-ui/react/ui/dropdown-menu";
import { FlagBanner, List } from "@phosphor-icons/react";
import Link from "next/link";
import { ListControls } from "@/components/list/list-controls";
import { SearchField } from "@/components/list/search-field";
import { TextMenu } from "@/components/list/text-menu";
import type { useRoadmapFilters } from "@/features/roadmap/hooks/use-roadmap-filters";
import type {
  BoardMilestone,
  BoardRequest,
} from "@/features/roadmap/lib/board";
import {
  ALL,
  AUDIENCE_LABELS,
  AUDIENCES,
  ownerOptions,
} from "@/features/roadmap/lib/board-filters";

/** A person or a milestone can have any name. */
const LONGEST_NAME = "max-w-50";

const AUDIENCE_OPTIONS = AUDIENCES.map((value) => ({
  label: AUDIENCE_LABELS[value],
  value,
}));

interface RoadmapControlsProps {
  base: string;
  controls: ReturnType<typeof useRoadmapFilters>;
  milestones: readonly BoardMilestone[];
  /** The stage map, when the board is wider than the screen. */
  navigator: React.ReactNode;
  requests: readonly BoardRequest[];
}

export function RoadmapControls({
  base,
  controls,
  milestones,
  navigator,
  requests,
}: RoadmapControlsProps) {
  const { clearFilters, filters, isFiltered, setFilter } = controls;
  const milestoneOptions = [
    { label: "All milestones", value: ALL },
    ...milestones.map(({ _id, name }) => ({ label: name, value: _id })),
  ];

  return (
    <ListControls
      menus={
        <>
          <TextMenu
            className={LONGEST_NAME}
            label="Owner"
            onValueChange={(owner) => setFilter("owner", owner)}
            options={ownerOptions(requests)}
            value={filters.owner}
          />
          <TextMenu
            className={LONGEST_NAME}
            footer={
              <DropdownMenuItem
                render={<Link href={`${base}/roadmap/milestones`} />}
              >
                <FlagBanner aria-hidden="true" />
                Manage milestones
              </DropdownMenuItem>
            }
            label="Milestone"
            onValueChange={(milestone) => setFilter("milestone", milestone)}
            options={milestoneOptions}
            value={filters.milestone}
          />
          <TextMenu
            label="Seen by"
            onValueChange={(audience) => setFilter("audience", audience)}
            options={AUDIENCE_OPTIONS}
            value={filters.audience}
          />
          {isFiltered ? (
            <Button onClick={clearFilters} variant="ghost">
              Clear
            </Button>
          ) : null}
        </>
      }
      search={
        <div className="flex flex-wrap items-center gap-4">
          <SearchField
            label="Search the roadmap"
            onValueChange={(search) => setFilter("search", search)}
            slashToFocus
            value={filters.search}
          />
          {navigator}
        </div>
      }
      views={
        <ButtonLink render={<Link href={base} />} variant="ghost">
          <List aria-hidden="true" />
          <span className="max-sm:sr-only">List</span>
        </ButtonLink>
      }
    />
  );
}
