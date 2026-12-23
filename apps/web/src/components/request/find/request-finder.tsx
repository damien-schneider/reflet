"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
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
import type {
  FoundRequest,
  RequestScope,
} from "@/components/request/find/use-request-search";
import {
  CREATE,
  useRequestSearch,
} from "@/components/request/find/use-request-search";
import { StageIcon } from "@/components/request/stage/stage-icon";
import { LiftMark } from "@/components/request/vote/lift-mark";
import { takeFocus } from "@/lib/take-focus";

export interface RequestFinderProps extends RequestScope {
  /** On a page it brings its own card. In a dialog or a popover it has one. */
  hasCard?: boolean;
  /** Offers a new request below the ones that were found. */
  onCreate?: (typed: string) => void;
  onPick: (request: FoundRequest) => void;
  /** Names what is offered before anybody types. */
  suggested?: { heading: string; nothing: string };
}

const LOOK_ALIKES = {
  heading: "Reads like this one",
  nothing: "Nothing reads like it. Search by a word.",
};

function FoundRow({
  onPick,
  request,
}: Pick<RequestFinderProps, "onPick"> & { request: FoundRequest }) {
  const { organizationStatus, status, title, voteCount } = request;
  return (
    <CommandItem onSelect={() => onPick(request)} value={request._id}>
      <LiftMark className="min-w-10 shrink-0" count={voteCount} />
      <span className="min-w-0 flex-1 truncate" title={title}>
        {title}
      </span>
      <StageIcon
        className="max-w-2/5 shrink-0"
        label={organizationStatus?.name}
        showLabel="wide"
        status={status}
      />
    </CommandItem>
  );
}

/** Finds one request, in a dialog, in a popover or on a page. */
export function RequestFinder({
  hasCard = false,
  onCreate,
  onPick,
  suggested = LOOK_ALIKES,
  ...scope
}: RequestFinderProps) {
  const { command, found, hasSearched, setTyped, typed } = useRequestSearch(
    scope,
    onCreate !== undefined
  );
  const nothing = scope.linkTo
    ? "No request matches, or it is linked already."
    : "No request matches this.";
  return (
    <Command
      chrome={hasCard ? "standalone" : "embedded"}
      className={cn(
        "pointer-coarse:[--cui-popup-item-min-height:2.75rem]",
        hasCard && "[--cui-popup-shadow:var(--shadow-raised)]"
      )}
      label="Find a request"
      shouldFilter={false}
      {...command}
    >
      <CommandInput
        onValueChange={setTyped}
        placeholder="Search your requests"
        ref={takeFocus}
        value={typed}
      />
      <CommandList className="@container">
        {found === undefined ? (
          <CommandLoading>Looking for requests</CommandLoading>
        ) : null}
        {found?.length === 0 ? (
          <div className="px-3 py-3" role="status">
            <Text size="label" tone="muted">
              {hasSearched ? nothing : suggested.nothing}
            </Text>
          </div>
        ) : null}
        {found && found.length > 0 ? (
          <CommandGroup heading={hasSearched ? "Requests" : suggested.heading}>
            {found.map((request) => (
              <FoundRow key={request._id} onPick={onPick} request={request} />
            ))}
          </CommandGroup>
        ) : null}
        {found && onCreate ? (
          <CommandItem onSelect={() => onCreate(typed.trim())} value={CREATE}>
            <PlusIcon aria-hidden="true" />
            Create a new request
          </CommandItem>
        ) : null}
      </CommandList>
    </Command>
  );
}
