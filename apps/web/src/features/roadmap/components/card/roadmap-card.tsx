import { cn } from "@ctrl-ui/react/lib/cn";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { ChatCircle, FlagBanner } from "@phosphor-icons/react";
import { PersonAvatar } from "@/components/person/person-avatar";
import { VisibilityMark } from "@/components/request/visibility-mark";
import { Demand } from "@/components/request/vote/demand";
import type { BoardRequest } from "@/features/roadmap/lib/board";
import { cardVisibility } from "@/features/roadmap/lib/card-visibility";
import { wordFor } from "@/lib/count-words";

function CardMilestones({ milestones }: Pick<BoardRequest, "milestones">) {
  const [first, ...others] = milestones;
  if (!first) {
    return <span className="flex-1" />;
  }
  return (
    <Text
      as="span"
      className="flex min-w-0 flex-1 items-center gap-1"
      size="label"
      title={milestones.map(({ name }) => name).join(", ")}
      tone="muted"
    >
      <FlagBanner aria-hidden="true" className="size-3.5 shrink-0" />
      <span className="sr-only">Milestone</span>
      <span className="truncate">{first.name}</span>
      {others.length > 0 ? <span>+{others.length}</span> : null}
    </Text>
  );
}

function CardFooter({ request }: { request: BoardRequest }) {
  const { assignee, commentCount, downvoteCount, isInternal, upvoteCount } =
    request;
  return (
    <div className="flex min-h-6 items-center gap-3.5 pt-0.5">
      {isInternal ? null : (
        <Demand votesAgainst={downvoteCount} votesFor={upvoteCount} />
      )}
      <CardMilestones milestones={request.milestones} />
      {commentCount > 0 ? (
        <Text
          as="span"
          className="flex shrink-0 items-center gap-1.5"
          numeric
          tone="muted"
        >
          <ChatCircle aria-hidden="true" className="size-4" />
          {commentCount}
          <span className="sr-only">
            {wordFor(commentCount, "reply", "replies")}
          </span>
        </Text>
      ) : null}
      {assignee ? (
        <PersonAvatar
          className="shrink-0"
          isLabelled
          person={{ ...assignee, avatarUrl: assignee.image }}
          size={22}
        />
      ) : null}
    </div>
  );
}

interface RoadmapCardProps {
  /** The way to move this card. Sits in the corner, over the title. */
  action?: React.ReactNode;
  /** The title as a link, a button, or plain text while it is carried. */
  children: React.ReactNode;
  /** Layout only. */
  className?: string;
  request: BoardRequest;
}

/** One request on the board: what it is, how many want it, who has it. */
export function RoadmapCard({
  action,
  children,
  className,
  request,
}: RoadmapCardProps) {
  const visibility = cardVisibility(request);
  return (
    <article
      className={cn(
        "group/card bg-card relative flex flex-col gap-2 rounded-xl px-4 py-3.5",
        className
      )}
    >
      {visibility === "public" ? null : (
        <VisibilityMark visibility={visibility} />
      )}
      <Heading
        className="line-clamp-2 text-pretty break-words pointer-coarse:me-7"
        level={3}
        size="body-lg"
        weight="medium"
      >
        {children}
      </Heading>
      {request.excerpt ? (
        <Text
          as="p"
          className="line-clamp-3 text-pretty break-words"
          tone="muted"
        >
          {request.excerpt}
        </Text>
      ) : null}
      <CardFooter request={request} />
      {action ? (
        <div className="absolute end-2 top-2.5 z-1">{action}</div>
      ) : null}
    </article>
  );
}
