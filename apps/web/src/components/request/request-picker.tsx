"use client";

import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ctrl-ui/react/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { ReactElement } from "react";
import { useState } from "react";
import { LiftMark } from "@/components/request/vote/lift-mark";

export interface PickableRequest {
  _id: string;
  title: string;
  voteCount: number;
}

interface RequestPickerProps<Request extends PickableRequest> {
  align?: "center" | "end" | "start";
  /** The button that opens the list. */
  children: ReactElement;
  onOpenChange?: (isOpen: boolean) => void;
  /** The list stays open, to link several in a row. */
  onPick: (request: Request) => void;
  onSearchChange: (search: string) => void;
  /** Already narrowed to the search. `undefined` while it loads. */
  requests: readonly Request[] | undefined;
  search: string;
}

type PickerListProps<Request extends PickableRequest> = Pick<
  RequestPickerProps<Request>,
  "onPick" | "onSearchChange" | "requests" | "search"
>;

function PickerList<Request extends PickableRequest>({
  onPick,
  onSearchChange,
  requests,
  search,
}: PickerListProps<Request>) {
  const [activeId, setActiveId] = useState("");
  // Results come from the server after the last key. Without this the row that
  // Enter would pick is one that is no longer listed.
  const isListed = requests?.some(({ _id }) => _id === activeId) === true;

  return (
    <Command
      chrome="embedded"
      label="Find a request"
      onValueChange={setActiveId}
      shouldFilter={false}
      value={isListed ? activeId : (requests?.[0]?._id ?? "")}
    >
      <CommandInput
        onValueChange={onSearchChange}
        placeholder="Find a request"
        value={search}
      />
      <CommandList>
        <CommandEmpty>
          <Text size="label" tone="muted">
            {requests === undefined
              ? "Looking…"
              : "No request matches, or it is linked already."}
          </Text>
        </CommandEmpty>
        {requests?.map((request) => (
          <CommandItem
            key={request._id}
            onSelect={() => onPick(request)}
            value={request._id}
          >
            <LiftMark className="shrink-0" count={request.voteCount} />
            <Text
              as="span"
              className="min-w-0 flex-1 truncate"
              size="label"
              title={request.title}
            >
              {request.title}
            </Text>
          </CommandItem>
        ))}
      </CommandList>
    </Command>
  );
}

/** Finds a request to link: to a release, to a milestone. */
export function RequestPicker<Request extends PickableRequest>({
  align = "start",
  children,
  onOpenChange,
  ...list
}: RequestPickerProps<Request>) {
  return (
    <Popover onOpenChange={onOpenChange}>
      <PopoverTrigger render={children} />
      <PopoverContent
        align={align}
        aria-label="Link a request"
        className="w-90 max-w-(--available-width)"
        padding="none"
      >
        <PickerList {...list} />
      </PopoverContent>
    </Popover>
  );
}
