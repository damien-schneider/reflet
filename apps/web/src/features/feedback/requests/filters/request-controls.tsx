"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { KanbanIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import { ListControls } from "@/components/list/list-controls";
import { SearchField } from "@/components/list/search-field";
import type { TextMenuOption } from "@/components/list/text-menu";
import { TextMenu } from "@/components/list/text-menu";
import { activeFilters } from "@/features/feedback/requests/filters/active-filters";
import { FilterMenu } from "@/features/feedback/requests/filters/filter-menu";
import type {
  RequestAudience,
  RequestFilters,
  RequestSort,
} from "@/features/feedback/requests/filters/request-filters";
import { boardHref } from "@/features/feedback/workspace/request-links";
import type {
  RequestWorkspace,
  Stage,
} from "@/features/feedback/workspace/types";
import { personName } from "@/lib/person";

const SORT_OPTIONS: readonly TextMenuOption<RequestSort>[] = [
  { label: "Needs an answer first", value: "waiting" },
  { label: "Most votes", value: "votes" },
  { label: "Newest", value: "newest" },
  { label: "Oldest", value: "oldest" },
  { label: "Most replies", value: "comments" },
];

const AUDIENCE_LABELS: readonly { label: string; value: RequestAudience }[] = [
  { label: "Everyone", value: "everyone" },
  { label: "Customers", value: "customers" },
  { label: "Added by the team", value: "team" },
  { label: "Team only", value: "private" },
  { label: "Waiting for approval", value: "pending" },
];

interface RequestControlsProps {
  /** Requests per audience, so nobody picks an empty one by surprise. */
  counts: Readonly<Record<RequestAudience, number>> | null;
  filters: RequestFilters;
  onChange: (change: Partial<RequestFilters>) => void;
  onClear: () => void;
  stages: readonly Stage[];
  workspace: RequestWorkspace;
}

export function RequestControls({
  counts,
  filters,
  onChange,
  onClear,
  stages,
  workspace,
}: RequestControlsProps) {
  const organizationId = workspace.id;
  const tags = useQuery(api.feedback.tags.list, { organizationId }) ?? [];
  const members =
    useQuery(api.organizations.members.list, { organizationId }) ?? [];
  const ownerNames = new Map(
    members.map(({ user, userId }) => [userId, personName(user ?? {})] as const)
  );
  return (
    <ListControls
      filters={activeFilters(filters, { ownerNames, stages, tags }, onChange)}
      menus={
        <>
          <FilterMenu
            filters={filters}
            members={members}
            onChange={onChange}
            stages={stages}
            tags={tags}
          />
          <TextMenu
            label="Whose requests"
            onValueChange={(audience) => onChange({ audience })}
            options={AUDIENCE_LABELS.map((option) => ({
              ...option,
              count: counts?.[option.value],
            }))}
            value={filters.audience}
          />
          <TextMenu
            label="Sort by"
            onValueChange={(sort) => onChange({ sort })}
            options={SORT_OPTIONS}
            value={filters.sort}
          />
        </>
      }
      onClearFilters={onClear}
      search={
        <SearchField
          label="Search requests"
          onValueChange={(query) => onChange({ query })}
          slashToFocus
          value={filters.query}
        />
      }
      views={
        <ButtonLink
          render={<Link href={boardHref(workspace.slug)} />}
          variant="ghost"
        >
          <KanbanIcon aria-hidden="true" />
          <span className="max-sm:sr-only">Board</span>
        </ButtonLink>
      }
    />
  );
}
