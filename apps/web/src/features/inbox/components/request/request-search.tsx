"use client";

import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandLoading,
} from "@ctrl-ui/react/ui/command";
import { Text } from "@ctrl-ui/react/ui/typography";
import { PlusIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { StageIcon } from "@/components/request/stage/stage-icon";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useHighlight } from "@/hooks/use-highlight";
import { countOf } from "@/lib/count-words";

const SEARCH_DELAY_MS = 200;
const CREATE = "create a new request";
/** The server already searched. Hiding rows again would only lose some. */
const showAll = () => 1;

type FoundRequest = FunctionReturnType<
  typeof api.duplicates.compare.search
>[number];

function FoundRequestItem({
  onSelect,
  request,
}: {
  onSelect: () => void;
  request: FoundRequest;
}) {
  const { organizationStatus, status, title, voteCount } = request;
  return (
    <CommandItem onSelect={onSelect} value={request._id}>
      <StageIcon
        label={organizationStatus?.name}
        showLabel={false}
        status={status}
      />
      <span className="min-w-0 flex-1 truncate">{title}</span>
      <Text as="span" className="shrink-0" numeric size="label" tone="muted">
        {countOf(voteCount, "vote")}
      </Text>
    </CommandItem>
  );
}

interface RequestSearchProps {
  /** What they wrote. Finds look-alikes before anybody types. */
  about: string;
  onCreate: (typed: string) => void;
  onSelect: (request: { id: Id<"feedback">; title: string }) => void;
  organizationId: Id<"organizations">;
}

/** Look for an existing request first, so one wish keeps one count. */
export function RequestSearch({
  about,
  onCreate,
  onSelect,
  organizationId,
}: RequestSearchProps) {
  const [typed, setTyped] = useState("");
  const query = useDebouncedValue(typed.trim(), SEARCH_DELAY_MS);
  const found = useQuery(api.duplicates.compare.search, {
    organizationId,
    text: query || about,
  });
  const highlight = useHighlight(
    found ? [...found.map(({ _id }) => _id), CREATE] : []
  );
  const nothing = query
    ? "No request matches this."
    : "No request looks like this one yet.";
  return (
    <Command
      chrome="embedded"
      filter={showAll}
      label="Find a request"
      {...highlight}
    >
      <CommandInput
        autoFocus
        onValueChange={setTyped}
        placeholder="Search your requests"
        value={typed}
      />
      <CommandList>
        {found === undefined ? (
          <CommandLoading>Looking for requests</CommandLoading>
        ) : null}
        {found?.length === 0 ? (
          <div className="px-3 py-2" role="status">
            <Text size="label" tone="muted">
              {nothing}
            </Text>
          </div>
        ) : null}
        {found && found.length > 0 ? (
          <CommandGroup
            heading={query ? "Requests" : "Closest to this conversation"}
          >
            {found.map((request) => (
              <FoundRequestItem
                key={request._id}
                onSelect={() =>
                  onSelect({ id: request._id, title: request.title })
                }
                request={request}
              />
            ))}
          </CommandGroup>
        ) : null}
        {found ? (
          <CommandItem onSelect={() => onCreate(typed.trim())} value={CREATE}>
            <PlusIcon aria-hidden="true" />
            Create a new request
          </CommandItem>
        ) : null}
      </CommandList>
    </Command>
  );
}
