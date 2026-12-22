import { Button } from "@ctrl-ui/react/ui/button";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { ChatCircle, Plus } from "@phosphor-icons/react";
import { PersonAvatar } from "@/components/person/person-avatar";
import { LiftVote } from "@/components/request/vote/lift-vote";
import type { Idea } from "@/features/marketing/product/demos/collect/ideas";
import { wordFor } from "@/lib/count-words";

interface IdeaListProps {
  ideas: readonly Idea[];
  onShare: () => void;
  onVotedChange: (id: string, isVoted: boolean) => void;
  votedIds: ReadonlySet<string>;
}

/** The board as people see it inside an app. */
export function IdeaList({
  ideas,
  onShare,
  onVotedChange,
  votedIds,
}: IdeaListProps) {
  return (
    <div className="bg-card shadow-raised flex flex-col gap-4 rounded-2xl p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <Heading level={3} size="heading-4" weight="semibold">
          Feedback
        </Heading>
        <Text size="caption" tone="muted">
          Most voted
        </Text>
      </div>
      <ul className="flex flex-col">
        {ideas.map(({ author, comments, id, title, votes }) => {
          const isVoted = votedIds.has(id);
          return (
            <li className="flex items-center gap-3 py-2" key={id}>
              <LiftVote
                className="shrink-0"
                count={votes + (isVoted ? 1 : 0)}
                isVoted={isVoted}
                onVotedChange={(next) => onVotedChange(id, next)}
                title={title}
              />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <Text className="text-pretty" size="label" weight="medium">
                  {title}
                </Text>
                <span className="flex items-center gap-1.5">
                  <PersonAvatar person={author} size={18} />
                  <Text size="caption" tone="muted">
                    {author.name}
                  </Text>
                </span>
              </span>
              <span className="text-muted-foreground flex items-center gap-1">
                <ChatCircle aria-hidden size={15} />
                <Text numeric size="caption" tone="muted">
                  {comments}
                </Text>
                <span className="sr-only">
                  {wordFor(comments, "comment", "comments")}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
      <Button
        className="mt-auto w-full"
        onClick={onShare}
        size="md"
        variant="surface"
      >
        <Plus aria-hidden />
        Share an idea
      </Button>
    </div>
  );
}
