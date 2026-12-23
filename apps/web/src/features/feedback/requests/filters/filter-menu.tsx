"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { Text } from "@ctrl-ui/react/ui/typography";
import { FunnelSimpleIcon } from "@phosphor-icons/react";
import type { RequestFilters } from "@/features/feedback/requests/filters/request-filters";
import {
  OWNER_ME,
  OWNER_NONE,
} from "@/features/feedback/requests/filters/request-filters";
import type {
  Member,
  Stage,
  WorkspaceTag,
} from "@/features/feedback/workspace/types";
import { TagMark } from "@/features/tags/tag-mark";
import { personName } from "@/lib/person";
import { orderStages } from "@/lib/stage";

const ANYBODY = "anybody";

const toggled = (ids: readonly string[], id: string): string[] =>
  ids.includes(id) ? ids.filter((candidate) => candidate !== id) : [...ids, id];

export interface FilterMenuProps {
  filters: RequestFilters;
  members: readonly Member[];
  onChange: (change: Partial<RequestFilters>) => void;
  stages: readonly Stage[];
  tags: readonly WorkspaceTag[];
}

function StageFilter({ filters, onChange, stages }: FilterMenuProps) {
  const picked = new Set(filters.stageIds);
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>Stage</DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        {orderStages(stages).map((stage) => (
          <DropdownMenuCheckboxItem
            checked={picked.has(stage._id)}
            closeOnClick={false}
            key={stage._id}
            onCheckedChange={() =>
              onChange({ stageIds: toggled(filters.stageIds, stage._id) })
            }
          >
            {stage.name}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

function TagFilter({ filters, onChange, tags }: FilterMenuProps) {
  const picked = new Set(filters.tagIds);
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>Tag</DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="max-h-[min(20rem,var(--available-height))] max-w-72">
        {tags.map((tag) => (
          <DropdownMenuCheckboxItem
            checked={picked.has(tag._id)}
            closeOnClick={false}
            key={tag._id}
            onCheckedChange={() =>
              onChange({ tagIds: toggled(filters.tagIds, tag._id) })
            }
          >
            <TagMark tag={tag} />
          </DropdownMenuCheckboxItem>
        ))}
        {tags.length === 0 ? (
          <div className="px-3 py-2">
            <Text size="label" tone="muted">
              No tags yet.
            </Text>
          </div>
        ) : null}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

function OwnerFilter({ filters, members, onChange }: FilterMenuProps) {
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>Owner</DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="max-h-[min(20rem,var(--available-height))] max-w-72">
        <DropdownMenuRadioGroup
          onValueChange={(owner: unknown) =>
            onChange({
              owner:
                typeof owner === "string" && owner !== ANYBODY ? owner : null,
            })
          }
          value={filters.owner ?? ANYBODY}
        >
          <DropdownMenuRadioItem value={ANYBODY}>Anybody</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value={OWNER_ME}>Me</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value={OWNER_NONE}>
            No owner
          </DropdownMenuRadioItem>
          {members.map(({ user, userId }) => (
            <DropdownMenuRadioItem key={userId} value={userId}>
              <span className="truncate">{personName(user ?? {})}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

/** Stage, tag and owner. What is picked shows as pills under the search. */
export function FilterMenu(props: FilterMenuProps) {
  const { stageIds, tagIds, owner } = props.filters;
  const count = stageIds.length + tagIds.length + (owner === null ? 0 : 1);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label={count === 0 ? "Filter" : `Filter, ${count} active`}
            className="[--cui-button-gap:0.375rem] [--cui-button-padding-inline:0.5rem]"
            variant="ghost"
          >
            <FunnelSimpleIcon aria-hidden="true" />
            Filter
          </Button>
        }
      />
      <DropdownMenuContent align="end">
        <StageFilter {...props} />
        <TagFilter {...props} />
        <OwnerFilter {...props} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
