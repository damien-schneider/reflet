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
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import { StageIcon } from "@/components/request/stage/stage-icon";
import { LiftMark } from "@/components/request/vote/lift-mark";
import { isAbout } from "@/features/feedback/compare/is-about";
import type {
  RequestCard,
  RequestId,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useHighlight } from "@/hooks/use-highlight";

const SEARCH_DELAY_MS = 200;

interface FindRequestProps {
  /** On a page it brings its own card. In a dialog it has one. */
  hasCard?: boolean;
  onPick: (request: RequestCard) => void;
  /** Before anybody types: the requests that read like this one. */
  similarTo?: { _id: RequestId; title: string };
  workspaceId: RequestWorkspace["id"];
}

function FoundRequest({
  onPick,
  request,
}: Pick<FindRequestProps, "onPick"> & { request: RequestCard }) {
  const { organizationStatus, status, title, voteCount } = request;
  return (
    <CommandItem onSelect={() => onPick(request)} value={request._id}>
      <LiftMark className="shrink-0" count={voteCount} />
      <span className="min-w-0 flex-1 truncate">{title}</span>
      <StageIcon label={organizationStatus?.name} status={status} />
    </CommandItem>
  );
}

const nothingText = (hasTyped: boolean): string =>
  hasTyped
    ? "No request matches this."
    : "Nothing reads like it. Search by a word.";

/** One other request: look-alikes first, any request once somebody types. */
export function FindRequest({
  hasCard = false,
  onPick,
  similarTo,
  workspaceId,
}: FindRequestProps) {
  const [typed, setTyped] = useState("");
  const text = useDebouncedValue(typed.trim(), SEARCH_DELAY_MS);
  const results = useQuery(api.duplicates.compare.search, {
    organizationId: workspaceId,
    similarTo: similarTo?._id,
    text,
  });
  const found =
    text || !similarTo ? results : results?.filter(isAbout(similarTo.title));
  const highlight = useHighlight((found ?? []).map(({ _id }) => _id));
  return (
    <Command
      chrome={hasCard ? "standalone" : "embedded"}
      className={hasCard ? "[--cui-popup-shadow:var(--shadow-raised)]" : ""}
      label="Find a request"
      shouldFilter={false}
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
          <div className="px-3 py-3" role="status">
            <Text size="label" tone="muted">
              {nothingText(text !== "")}
            </Text>
          </div>
        ) : null}
        {found && found.length > 0 ? (
          <CommandGroup heading={text ? "Requests" : "Reads like this one"}>
            {found.map((request) => (
              <FoundRequest
                key={request._id}
                onPick={onPick}
                request={request}
              />
            ))}
          </CommandGroup>
        ) : null}
      </CommandList>
    </Command>
  );
}
