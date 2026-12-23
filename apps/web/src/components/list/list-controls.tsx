"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { X } from "@phosphor-icons/react";

export interface ActiveFilter {
  id: string;
  label: string;
  onRemove: () => void;
}

interface ListControlsProps {
  /** What narrows the list right now. Each one can be taken off. */
  filters?: readonly ActiveFilter[];
  /** TextMenus, side by side. */
  menus?: React.ReactNode;
  onClearFilters?: () => void;
  /** A SearchField. */
  search?: React.ReactNode;
  /** Ghost buttons to the same content in another shape, e.g. "Board". */
  views?: React.ReactNode;
}

/** The pill that had focus is about to go, so focus moves to a neighbour. */
function focusNeighbour(pill: HTMLElement) {
  const item = pill.closest("li");
  const neighbour = item?.nextElementSibling ?? item?.previousElementSibling;
  neighbour?.querySelector("button")?.focus();
}

function ActiveFilters({
  filters,
  onClearFilters,
}: Required<Pick<ListControlsProps, "filters">> &
  Pick<ListControlsProps, "onClearFilters">) {
  return (
    <ul
      aria-label="Active filters"
      className="flex w-full flex-wrap items-center gap-1.5"
    >
      {filters.map((filter) => (
        <li className="min-w-0" key={filter.id}>
          <Button
            aria-label={`Remove filter: ${filter.label}`}
            className="max-w-full"
            onClick={(event) => {
              focusNeighbour(event.currentTarget);
              filter.onRemove();
            }}
            size="xs"
            variant="surface"
          >
            <span className="truncate">{filter.label}</span>
            <X aria-hidden="true" />
          </Button>
        </li>
      ))}
      {onClearFilters && filters.length > 1 ? (
        <li>
          <Button onClick={onClearFilters} size="xs" variant="ghost">
            Clear all
          </Button>
        </li>
      ) : null}
    </ul>
  );
}

/**
 * The line above a list: search on the left, choices on the right. Where they
 * don't both fit, the choices take their own line instead of cutting their words.
 */
export function ListControls({
  filters = [],
  menus,
  onClearFilters,
  search,
  views,
}: ListControlsProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
      {search ? <div className="w-full sm:w-auto">{search}</div> : null}
      {menus || views ? (
        <div
          className={cn(
            "-ms-2 flex min-w-0 flex-wrap items-center gap-1 max-sm:grow",
            !views && "-me-2"
          )}
        >
          {menus}
          {views ? (
            <div
              className={cn(
                "flex items-center gap-1 max-sm:ms-auto",
                menus && "sm:ms-2"
              )}
            >
              {views}
            </div>
          ) : null}
        </div>
      ) : null}
      {filters.length > 0 ? (
        <ActiveFilters filters={filters} onClearFilters={onClearFilters} />
      ) : null}
    </div>
  );
}
