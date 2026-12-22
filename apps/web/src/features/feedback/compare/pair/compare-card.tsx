import { cn } from "@ctrl-ui/react/lib/cn";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { ChatCircleIcon, CheckIcon, GitMergeIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { PersonAvatar } from "@/components/person/person-avatar";
import { StageIcon } from "@/components/request/stage/stage-icon";
import { LiftMark } from "@/components/request/vote/lift-mark";
import { requestHref } from "@/features/feedback/workspace/request-links";
import {
  authorName,
  requestAuthor,
} from "@/features/feedback/workspace/request-person";
import type { RequestCard } from "@/features/feedback/workspace/types";
import { countOf } from "@/lib/count-words";

interface CompareCardProps {
  /** Why it is the one to keep. */
  note?: string;
  request: RequestCard;
  slug: string;
  stays: boolean;
}

function CardRole({ note, stays }: Pick<CompareCardProps, "note" | "stays">) {
  const RoleIcon = stays ? CheckIcon : GitMergeIcon;
  return (
    <div className="text-muted-foreground flex items-center gap-1.5">
      <RoleIcon aria-hidden="true" className="size-3.5" />
      <Text as="span" size="caption" tone="muted" weight="medium">
        {stays ? "Stays" : "Merges in"}
      </Text>
      {note ? (
        <Text as="span" className="ms-auto" size="caption" tone="muted">
          {note}
        </Text>
      ) : null}
    </div>
  );
}

const repliesText = (count: number): string =>
  countOf(count, "reply", "replies");

function CardFoot({ request }: Pick<CompareCardProps, "request">) {
  const { author, commentCount, voteCount } = request;
  return (
    <div className="mt-auto flex items-center gap-4 pt-4">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <PersonAvatar person={requestAuthor(author)} size={28} />
        <Text as="span" className="truncate" weight="medium">
          {authorName(author)}
        </Text>
        {author.company ? (
          <Text as="span" className="truncate max-sm:hidden" tone="muted">
            {author.company}
          </Text>
        ) : null}
      </div>
      <LiftMark className="shrink-0" count={voteCount} />
      <span className="text-muted-foreground flex shrink-0 items-center gap-1.5">
        <ChatCircleIcon aria-hidden="true" className="size-4" />
        <Text aria-hidden="true" as="span" numeric tone="muted">
          {commentCount}
        </Text>
        <span className="sr-only">{repliesText(commentCount)}</span>
      </span>
    </div>
  );
}

/** One of the two requests. The raised one is the one that stays. */
export function CompareCard({ note, request, slug, stays }: CompareCardProps) {
  const { _id, excerpt, organizationStatus, status, title } = request;
  return (
    <article
      aria-label={`${stays ? "Stays" : "Merges in"}: ${title}`}
      className={cn(
        "animate-in fade-in flex min-w-0 flex-col gap-3.5 rounded-xl px-6 pt-5 pb-5.5 duration-(--duration-slow) motion-reduce:animate-none max-md:px-5 md:min-h-58 md:flex-1",
        stays
          ? "bg-card shadow-raised md:slide-in-from-left-6"
          : "border-line md:slide-in-from-right-6 border"
      )}
    >
      <CardRole note={note} stays={stays} />
      <div className="flex items-start justify-between gap-3">
        <Heading className="min-w-0 text-balance break-words" level={2}>
          <Link
            className="rounded-sm underline-offset-3 hover:underline"
            href={requestHref(slug, _id)}
          >
            {title}
          </Link>
        </Heading>
        <StageIcon
          className="mt-1 max-w-2/5 shrink-0"
          label={organizationStatus?.name}
          status={status}
        />
      </div>
      <Text className="line-clamp-6 shrink-0 break-words" size="body-lg">
        {excerpt || "No more than the title."}
      </Text>
      <CardFoot request={request} />
    </article>
  );
}
