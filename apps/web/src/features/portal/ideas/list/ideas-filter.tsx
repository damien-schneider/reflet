"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { CaretDownIcon, FunnelSimpleIcon } from "@phosphor-icons/react";
import { StageIcon } from "@/components/request/stage/stage-icon";
import type {
  IdeaStage,
  IdeasView,
  IdeaTag,
} from "@/features/portal/ideas/list/ideas-view";
import { chosenOf } from "@/features/portal/ideas/list/ideas-view";
import type { ChangeView } from "@/features/portal/ideas/list/use-ideas-view";
import { countOf } from "@/lib/count-words";
import { orderStages } from "@/lib/stage";

const ALL_STAGES = "All stages";

const toggled = (ids: readonly string[], id: string): string[] =>
  ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id];

interface IdeasFilterProps {
  onChange: ChangeView;
  stages: readonly IdeaStage[];
  tags: readonly IdeaTag[];
  view: IdeasView;
}

/** The filter in words, so nobody has to open it to know what is hidden. */
const filterLabel = ({
  stages,
  tags,
  view,
}: Omit<IdeasFilterProps, "onChange">): string => {
  const chosenStages = chosenOf(stages, view.statusIds);
  const chosenTags = chosenOf(tags, view.tagIds);
  const [stage] = chosenStages;
  const [tag] = chosenTags;
  const stageText =
    chosenStages.length > 1
      ? countOf(chosenStages.length, "stage")
      : (stage?.name ?? (view.hidesFinished ? "Still open" : null));
  const label = chosenTags.length === 1 ? tag?.name : null;
  const tagText =
    chosenTags.length > 0 ? (label ?? countOf(chosenTags.length, "tag")) : null;
  return [stageText, tagText].filter(Boolean).join(", ") || ALL_STAGES;
};

function StageChoices({ onChange, stages, view }: IdeasFilterProps) {
  const chosen = new Set(view.statusIds);
  return (
    <DropdownMenuGroup>
      <DropdownMenuLabel>Stage</DropdownMenuLabel>
      {orderStages(stages).map((stage) => (
        <DropdownMenuCheckboxItem
          checked={chosen.has(stage._id)}
          closeOnClick={false}
          key={stage._id}
          onCheckedChange={() =>
            onChange({ statusIds: toggled(view.statusIds, stage._id) })
          }
        >
          <StageIcon label={stage.name} status={stage.semanticStatus} />
        </DropdownMenuCheckboxItem>
      ))}
      <DropdownMenuCheckboxItem
        checked={view.hidesFinished}
        closeOnClick={false}
        disabled={view.statusIds.length > 0}
        onCheckedChange={(hidesFinished) => onChange({ hidesFinished })}
      >
        Hide shipped and closed
      </DropdownMenuCheckboxItem>
    </DropdownMenuGroup>
  );
}

function TagChoices({ onChange, tags, view }: IdeasFilterProps) {
  const chosen = new Set(view.tagIds);
  return (
    <DropdownMenuGroup>
      <DropdownMenuLabel>Tags</DropdownMenuLabel>
      {tags.map((tag) => (
        <DropdownMenuCheckboxItem
          checked={chosen.has(tag._id)}
          closeOnClick={false}
          key={tag._id}
          onCheckedChange={() =>
            onChange({ tagIds: toggled(view.tagIds, tag._id) })
          }
        >
          {tag.name}
        </DropdownMenuCheckboxItem>
      ))}
    </DropdownMenuGroup>
  );
}

/** Stages and tags in one menu: words on a desktop, a sign on a phone. */
export function IdeasFilter(props: IdeasFilterProps) {
  const { onChange, tags } = props;
  const label = filterLabel(props);
  const isActive = label !== ALL_STAGES;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label={`Filter: ${label}`}
            className="min-w-0 [--cui-button-gap:0.25rem] [--cui-button-padding-inline:0.5rem] pointer-coarse:min-h-11"
            variant="ghost"
          >
            <span
              className={
                isActive ? "max-w-40 truncate sm:max-w-60" : "max-sm:sr-only"
              }
            >
              {label}
            </span>
            <CaretDownIcon aria-hidden="true" className="max-sm:hidden" />
            <FunnelSimpleIcon aria-hidden="true" className="sm:hidden" />
          </Button>
        }
      />
      <DropdownMenuContent
        align="end"
        className="max-h-[min(24rem,var(--available-height))] w-60"
      >
        <StageChoices {...props} />
        {tags.length > 0 ? (
          <>
            <DropdownMenuSeparator />
            <TagChoices {...props} />
          </>
        ) : null}
        {isActive ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() =>
                onChange({ hidesFinished: false, statusIds: [], tagIds: [] })
              }
            >
              Show all ideas
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
