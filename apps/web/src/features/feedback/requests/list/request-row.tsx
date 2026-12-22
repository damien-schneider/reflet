"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Checkbox } from "@ctrl-ui/react/ui/checkbox";
import { Text } from "@ctrl-ui/react/ui/typography";
import { PushPinIcon } from "@phosphor-icons/react";
import { publicationState } from "@reflet/backend/convex/feedback/property_values";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PersonAvatar } from "@/components/person/person-avatar";
import { SimilarFlag } from "@/components/request/similar-flag";
import { VisibilityMark } from "@/components/request/visibility-mark";
import { Demand } from "@/components/request/vote/demand";
import type { RowPartProps } from "@/features/feedback/requests/list/request-row-end";
import { RequestRowEnd } from "@/features/feedback/requests/list/request-row-end";
import {
  compareHref,
  requestHref,
} from "@/features/feedback/workspace/request-links";
import {
  authorName,
  requestAuthor,
} from "@/features/feedback/workspace/request-person";
import type { RequestRow as Request } from "@/features/feedback/workspace/types";

function RowMarks({ request }: Pick<RowPartProps, "request">) {
  const publication = publicationState(request);
  if (publication === "pending") {
    return <VisibilityMark showLabel={false} visibility="waiting_approval" />;
  }
  return publication === "internal" ? (
    <VisibilityMark showLabel={false} visibility="team_only" />
  ) : null;
}

function RowTitle({ actions, request }: RowPartProps) {
  const router = useRouter();
  const { similarTo } = request;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 sm:flex-nowrap">
      <span className="flex min-w-0 items-baseline gap-1.5">
        {request.isPinned ? (
          <>
            <PushPinIcon
              aria-hidden="true"
              className="text-muted-foreground size-3.5 shrink-0 translate-y-0.5"
              weight="fill"
            />
            <span className="sr-only">Pinned</span>
          </>
        ) : null}
        <Link
          className="min-w-0 outline-none after:absolute after:inset-0"
          data-request-link=""
          href={requestHref(actions.workspace.slug, request._id)}
          onClick={() => actions.rememberVisit(request._id)}
          ref={actions.openedId === request._id ? actions.returnTo : undefined}
        >
          <Text
            as="span"
            className="line-clamp-2 break-words sm:line-clamp-1"
            size="heading-4"
          >
            {request.title}
          </Text>
        </Link>
      </span>
      <RowMarks request={request} />
      {similarTo ? (
        <SimilarFlag
          className="relative z-1 min-w-24"
          onCompare={() =>
            router.push(
              compareHref(actions.workspace.slug, {
                firstId: request._id,
                secondId: similarTo.feedbackId,
              })
            )
          }
          title={similarTo.title}
        />
      ) : null}
    </div>
  );
}

function RowQuote({ request }: Pick<RowPartProps, "request">) {
  const { author, excerpt } = request;
  return (
    <div className="flex min-w-0 items-center gap-2">
      <PersonAvatar person={requestAuthor(author)} size={18} />
      <Text as="p" className="min-w-0 truncate" size="label" tone="muted">
        <span className="sr-only">{authorName(author)}: </span>
        {excerpt || `Asked by ${authorName(author)}`}
      </Text>
    </div>
  );
}

/** Sits in the margin, so the list keeps its shape while nobody selects. */
function RowCheckbox({ actions, request }: RowPartProps) {
  const isSelecting = actions.selectedIds.size > 0;
  const isSelected = actions.selectedIds.has(request._id);
  return (
    <span
      className={cn(
        "relative z-1 flex shrink-0 self-start pt-0.5 transition-opacity duration-(--duration-fast) lg:absolute lg:top-4 lg:-left-6 lg:pt-0",
        !isSelecting &&
          "opacity-0 group-hover/row:opacity-100 has-focus-visible:opacity-100 max-lg:hidden"
      )}
    >
      <Checkbox
        aria-label={`Select ${request.title}`}
        checked={isSelected}
        onCheckedChange={() => actions.toggle(request._id)}
      />
    </span>
  );
}

interface RequestRowProps {
  actions: RowPartProps["actions"];
  request: Request;
}

export function RequestRow({ actions, request }: RequestRowProps) {
  const isSelected = actions.selectedIds.has(request._id);
  return (
    <li
      className={cn(
        "group/row has-[[data-request-link]:focus-visible]:outline-ring hover:bg-hover focus-within:bg-hover relative flex items-start gap-3 rounded-md px-3 py-3.5 transition-colors duration-(--duration-fast) has-[[data-request-link]:focus-visible]:outline-2 has-[[data-request-link]:focus-visible]:-outline-offset-1 sm:gap-5 sm:px-4",
        isSelected && "bg-selected hover:bg-selected"
      )}
      data-request-id={request._id}
    >
      <RowCheckbox actions={actions} request={request} />
      <Demand
        className="relative z-1 shrink-0"
        votesAgainst={request.downvoteCount}
        votesFor={request.upvoteCount}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-x-5 gap-y-1.5 sm:flex-row">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <RowTitle actions={actions} request={request} />
          <RowQuote request={request} />
        </div>
        <RequestRowEnd actions={actions} request={request} />
      </div>
    </li>
  );
}
