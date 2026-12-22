"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { SearchField } from "@/components/list/search-field";
import { TextMenu } from "@/components/list/text-menu";
import { IdeasFilter } from "@/features/portal/ideas/list/ideas-filter";
import type {
  IdeaStage,
  IdeasView,
  IdeaTag,
} from "@/features/portal/ideas/list/ideas-view";
import { SORTS } from "@/features/portal/ideas/list/ideas-view";
import type { ChangeView } from "@/features/portal/ideas/list/use-ideas-view";

interface IdeasToolbarProps {
  onChange: ChangeView;
  stages: readonly IdeaStage[];
  tags: readonly IdeaTag[];
  view: IdeasView;
}

/** The order on the left; what is left out on the right. */
export function IdeasToolbar(props: IdeasToolbarProps) {
  const { onChange, view } = props;
  const [isSearching, setIsSearching] = useState(view.search !== "");
  const isOpen = isSearching || view.search !== "";
  return (
    <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
      <TextMenu
        align="start"
        className="-ms-2 pointer-coarse:min-h-11"
        label="Sort by"
        onValueChange={(sort) => onChange({ sort })}
        options={SORTS}
        value={view.sort}
      />
      <div
        className={cn(
          "ms-auto -me-2 flex min-w-0 items-center gap-1",
          isOpen && "max-sm:order-last max-sm:me-0 max-sm:w-full"
        )}
      >
        {isOpen ? (
          <SearchField
            focusOnOpen={isSearching}
            label="Search ideas"
            onDismiss={() => setIsSearching(false)}
            onValueChange={(search) => onChange({ search })}
            value={view.search}
          />
        ) : (
          <Button
            aria-label="Search ideas"
            className="pointer-coarse:min-h-11"
            iconOnly
            onClick={() => setIsSearching(true)}
            variant="ghost"
          >
            <MagnifyingGlassIcon aria-hidden="true" />
          </Button>
        )}
      </div>
      <div className={cn("-me-2 min-w-0", isOpen && "max-sm:ms-auto")}>
        <IdeasFilter {...props} />
      </div>
    </div>
  );
}
