"use client";

import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { PushPinIcon } from "@phosphor-icons/react";
import { publicationState } from "@reflet/backend/convex/feedback/property_values";
import type { Ref } from "react";
import { VisibilityMark } from "@/components/request/visibility-mark";
import { Demand } from "@/components/request/vote/demand";
import { askedText } from "@/features/feedback/request/head/asked-text";
import type { RequestDetail } from "@/features/feedback/workspace/types";

function RequestDemand({ request }: { request: RequestDetail }) {
  const { author, askedFrom, downvoteCount, upvoteCount } = request;
  if (upvoteCount + downvoteCount > 0) {
    return (
      <Demand
        layout="wide"
        votesAgainst={downvoteCount}
        votesFor={upvoteCount}
      />
    );
  }
  return (
    <span className="flex flex-wrap gap-x-2.5">
      <Text as="span" size="label" tone="muted" weight="semibold">
        No votes yet
      </Text>
      {askedFrom === "widget" && author.kind === "visitor" ? (
        <Text as="span" size="label" tone="muted">
          Visitors can’t vote until your app signs them in.
        </Text>
      ) : null}
    </span>
  );
}

interface RequestHeadProps {
  request: RequestDetail;
  /** Where people go on after they changed the words. */
  titleRef?: Ref<HTMLHeadingElement>;
}

/** The title, how much it is wanted, and where it came from. */
export function RequestHead({ request, titleRef }: RequestHeadProps) {
  const isTeamOnly = publicationState(request) === "internal";
  return (
    <header className="flex flex-col gap-3">
      <Heading
        className="text-balance break-words"
        level={1}
        ref={titleRef}
        size="heading-1"
        tabIndex={-1}
      >
        {request.isPinned ? (
          <>
            <PushPinIcon
              aria-hidden="true"
              className="text-muted-foreground me-2.5 inline size-5 align-baseline"
              weight="fill"
            />
            <span className="sr-only">Pinned: </span>
          </>
        ) : null}
        {request.title}
      </Heading>
      <div className="flex flex-col gap-1">
        <div className="flex min-h-5 flex-wrap items-center gap-x-5 gap-y-1">
          <RequestDemand request={request} />
          {isTeamOnly ? <VisibilityMark visibility="team_only" /> : null}
        </div>
        <Text as="p" size="label" suppressHydrationWarning tone="muted">
          {askedText(request)}
        </Text>
      </div>
    </header>
  );
}
