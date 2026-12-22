"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { TrashIcon } from "@phosphor-icons/react";
import { formatFullDate } from "@/components/list/relative-age-format";
import { PersonAvatar } from "@/components/person/person-avatar";
import { votesText } from "@/components/request/vote/format-count";
import { daysLeftText, isGoneSoon } from "@/features/feedback/trash/days-left";
import type { TrashedRequest } from "@/features/feedback/trash/use-trash-actions";
import {
  authorName,
  requestAuthor,
} from "@/features/feedback/workspace/request-person";

interface TrashRowProps {
  isBusy: boolean;
  onDelete: () => void;
  onRestore: () => void;
  request: TrashedRequest;
}

function DeleteButton({
  isBusy,
  onDelete,
  title,
}: Pick<TrashRowProps, "isBusy" | "onDelete"> & { title: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            aria-label={`Delete ${title} forever`}
            disabled={isBusy}
            focusableWhenDisabled
            iconOnly
            onClick={onDelete}
            variant="quiet"
          />
        }
      >
        <TrashIcon aria-hidden="true" />
      </TooltipTrigger>
      <TooltipContent>Delete forever</TooltipContent>
    </Tooltip>
  );
}

function DaysLeft({
  daysRemaining,
  deletedAt,
}: Pick<TrashedRequest, "daysRemaining" | "deletedAt">) {
  return (
    <Text
      as="span"
      className="shrink-0"
      size="label"
      title={`Deleted ${formatFullDate(deletedAt)}`}
      tone={isGoneSoon(daysRemaining) ? "warning" : "muted"}
    >
      {daysLeftText(daysRemaining)}
    </Text>
  );
}

export function TrashRow({
  isBusy,
  onDelete,
  onRestore,
  request,
}: TrashRowProps) {
  const { author, daysRemaining, deletedAt, publication, title, voteCount } =
    request;
  const isRejected = publication === "rejected";
  return (
    <li className="hover:bg-hover flex flex-wrap items-center gap-x-5 gap-y-2 rounded-md px-3 py-3.5 transition-colors duration-(--duration-fast) sm:flex-nowrap sm:px-4">
      <div className="flex min-w-0 flex-1 basis-full flex-col gap-1.5 sm:basis-0">
        <Heading
          className="line-clamp-2 break-words sm:line-clamp-1"
          level={2}
          size="heading-4"
        >
          {title}
        </Heading>
        <div className="flex min-w-0 items-center gap-2">
          <PersonAvatar person={requestAuthor(author)} size={18} />
          <Text
            as="p"
            className="min-w-0 sm:truncate"
            size="label"
            tone="muted"
          >
            {authorName(author)}, {votesText(voteCount)}
            {isRejected ? ". Rejected, goes back to review." : null}
          </Text>
        </div>
      </div>
      <DaysLeft daysRemaining={daysRemaining} deletedAt={deletedAt} />
      <div className="flex shrink-0 items-center gap-1 max-sm:ml-auto">
        <Button
          aria-label={`Restore ${title}`}
          disabled={isBusy}
          focusableWhenDisabled
          onClick={onRestore}
          variant="surface"
        >
          {isBusy ? <Spinner size="xs" /> : null}
          Restore
        </Button>
        <DeleteButton isBusy={isBusy} onDelete={onDelete} title={title} />
      </div>
    </li>
  );
}
