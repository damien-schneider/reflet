"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { LiftVote } from "@/components/request/vote/lift-vote";
import { JOIN_INTERVAL_MS } from "@/features/homepage/components/hero/crowd/crowd-choreography";
import { PlayCard } from "@/features/homepage/components/hero/play/cards/play-card";
import { useArrivals } from "@/features/homepage/components/hero/play/cards/use-arrivals";
import { EXAMPLE } from "@/features/homepage/components/hero/play/play-moments";

interface VoteCardProps {
  isVoted: boolean;
  onRecruit: () => void;
  onVote: (isVoted: boolean) => void;
  ownQuestion: string | null;
  votes: number;
}

function votersText({
  isOwn,
  isVoted,
  votes,
}: {
  isOwn: boolean;
  isVoted: boolean;
  votes: number;
}) {
  if (isOwn) {
    return `You and ${votes - 1} others voted`;
  }
  return isVoted
    ? `You, ${EXAMPLE.asker} and ${votes - 2} others voted`
    : `${EXAMPLE.asker} and ${votes - 1} others voted`;
}

export function VoteCard({
  isVoted,
  onRecruit,
  onVote,
  ownQuestion,
  votes,
}: VoteCardProps) {
  const shown = useArrivals(votes, JOIN_INTERVAL_MS);
  const title = ownQuestion ?? EXAMPLE.request;
  const isOwn = ownQuestion !== null;
  return (
    <PlayCard className="flex items-center gap-3 pl-3">
      <LiftVote
        count={shown}
        disabledReason="You asked, so your vote is in."
        isDisabled={isOwn}
        isVoted={isOwn || isVoted}
        onVotedChange={onVote}
        title={title}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <Text as="p" className="wrap-anywhere" weight="medium">
          {title}
        </Text>
        <Text as="p" numeric size="caption" tone="muted">
          {votersText({ isOwn, isVoted, votes })}
        </Text>
        <div className="-ml-2">
          <Button onClick={onRecruit} size="xs" variant="quiet">
            Bring one more
          </Button>
        </div>
      </div>
    </PlayCard>
  );
}
