"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Plus } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { useState } from "react";
import { RequestPicker } from "@/components/request/request-picker";
import type { WrittenFor } from "@/features/changelog/hooks/editor/use-written-for";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

const SEARCH_DELAY_MS = 200;
const MAX_RESULTS = 8;

interface LinkRequestProps {
  organizationId: Id<"organizations">;
  releaseId: Id<"releases"> | null;
  writtenFor: WrittenFor;
}

/** Finds the requests this release answers. */
export function LinkRequest({
  organizationId,
  releaseId,
  writtenFor,
}: LinkRequestProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const settledSearch = useDebouncedValue(search.trim(), SEARCH_DELAY_MS);
  const available = useQuery(
    api.changelog.feedback_links.getAvailableFeedback,
    isOpen
      ? {
          excludeReleaseId: releaseId ?? undefined,
          organizationId,
          search: settledSearch || undefined,
        }
      : "skip"
  );
  const linkedIds = new Set(writtenFor.requests.map(({ id }) => id));
  const hasSome = linkedIds.size > 0;

  return (
    <RequestPicker
      onOpenChange={setIsOpen}
      onPick={({ _id }) => writtenFor.link([_id])}
      onSearchChange={setSearch}
      requests={available
        ?.filter(({ _id }) => !linkedIds.has(_id))
        .slice(0, MAX_RESULTS)}
      search={search}
    >
      <Button
        className="-ms-2 [--cui-button-padding-inline:0.5rem]"
        variant="quiet"
      >
        <Plus aria-hidden="true" />
        {hasSome ? "Link another request" : "Link a request"}
      </Button>
    </RequestPicker>
  );
}
