"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { Text } from "@ctrl-ui/react/ui/typography";
import { votesText } from "@/components/request/vote/format-count";
import { LiftArrow } from "@/components/request/vote/lift-arrow";
import { RollingCount } from "@/components/request/vote/rolling-count";

const SIZES = {
  lg: {
    count: "body-lg",
    horizontal: "[--cui-button-icon:1.375rem]",
    vertical:
      "w-14 [--cui-button-gap:0.25rem] [--cui-button-icon:1.5rem] [--cui-button-padding-block:0.625rem]",
  },
  md: {
    count: "heading-4",
    horizontal: "[--cui-button-icon:1.25rem]",
    vertical:
      "w-11 [--cui-button-gap:0.1875rem] [--cui-button-icon:1.25rem] [--cui-button-padding-block:0.5rem]",
  },
  sm: {
    count: "label",
    horizontal: "[--cui-button-icon:1rem]",
    vertical:
      "w-9 [--cui-button-gap:0.125rem] [--cui-button-icon:1rem] [--cui-button-padding-block:0.375rem]",
  },
} as const;

interface VoteHint {
  detail?: string;
  title: string;
}

const hintFor = ({
  disabledReason,
  isDisabled,
  isVoted,
}: Pick<
  LiftVoteProps,
  "disabledReason" | "isDisabled" | "isVoted"
>): VoteHint | null => {
  if (isDisabled) {
    return disabledReason ? { title: disabledReason } : null;
  }
  return isVoted
    ? { detail: "Click to take your vote back.", title: "You voted" }
    : null;
};

function VoteHintContent({
  hint,
  side,
}: {
  hint: VoteHint;
  side: "right" | "top";
}) {
  return (
    <TooltipContent side={side}>
      <span className="flex flex-col">
        <Text as="span" size="caption" weight="semibold">
          {hint.title}
        </Text>
        {hint.detail ? (
          <Text as="span" size="caption">
            {hint.detail}
          </Text>
        ) : null}
      </span>
    </TooltipContent>
  );
}

interface LiftVoteProps {
  className?: string;
  count: number;
  direction?: "vertical" | "horizontal";
  /** Shown when somebody tries: "Voting is closed on shipped requests." */
  disabledReason?: string;
  isDisabled?: boolean;
  /** The vote is on its way. The control keeps its look and ignores clicks. */
  isPending?: boolean;
  isVoted: boolean;
  /** Set it for signed-out people: a click asks them in and never votes. */
  onSignInNeeded?: () => void;
  onVotedChange?: (isVoted: boolean) => void;
  size?: keyof typeof SIZES;
  /** The request's title, for people who hear the button. */
  title: string;
}

export function LiftVote({
  className,
  count,
  direction = "vertical",
  disabledReason,
  isDisabled = false,
  isPending = false,
  isVoted,
  onSignInNeeded,
  onVotedChange,
  size = "md",
  title,
}: LiftVoteProps) {
  const hint = hintFor({ disabledReason, isDisabled, isVoted });
  const verb = onSignInNeeded ? "Sign in to vote for" : "Vote for";
  const vote = onSignInNeeded ?? (() => onVotedChange?.(!isVoted));
  return (
    <Tooltip disabled={hint === null}>
      <TooltipTrigger
        render={
          <Button
            active={isVoted}
            aria-busy={isPending || undefined}
            aria-haspopup={onSignInNeeded ? "dialog" : undefined}
            aria-label={`${verb} ${title}, ${votesText(count)}`}
            aria-pressed={onSignInNeeded ? undefined : isVoted}
            className={cn(
              "group/lift [--cui-button-active-background:var(--highlight)] [--cui-button-active-hover-background:var(--highlight)] [--cui-button-padding-inline:0.625rem]",
              direction === "vertical" && "[--cui-button-padding-inline:0]",
              SIZES[size][direction],
              className
            )}
            disabled={isDisabled}
            focusableWhenDisabled
            layout={direction === "vertical" ? "tile" : "inline"}
            onClick={isPending ? undefined : vote}
            size={size}
            variant="ghost"
          />
        }
      >
        <LiftArrow isInteractive={!isDisabled} isVoted={isVoted} />
        <Text
          as="span"
          numeric
          size={SIZES[size].count}
          tone="foreground"
          weight="semibold"
        >
          <RollingCount count={count} />
        </Text>
      </TooltipTrigger>
      {hint ? (
        <VoteHintContent
          hint={hint}
          side={direction === "vertical" ? "right" : "top"}
        />
      ) : null}
    </Tooltip>
  );
}
