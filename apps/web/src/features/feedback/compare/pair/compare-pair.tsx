"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  ArrowRightIcon,
  ArrowsLeftRightIcon,
  ArrowsSplitIcon,
  GitMergeIcon,
} from "@phosphor-icons/react";
import { useState } from "react";
import { Notice } from "@/components/state/notice";
import { CompareCard } from "@/features/feedback/compare/pair/compare-card";
import type { Comparison } from "@/features/feedback/compare/pair/merge-direction";
import {
  directionOf,
  stayReason,
} from "@/features/feedback/compare/pair/merge-direction";
import { MergeOutcome } from "@/features/feedback/compare/pair/merge-outcome";
import { useSettlePair } from "@/features/feedback/compare/pair/use-settle-pair";
import type { CompareState } from "@/features/feedback/compare/use-comparison";
import type {
  RequestId,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";
import { useLeaveSignal } from "@/hooks/use-leave-signal";

export type PairAnswer = "merge" | "separate";

interface ComparePairProps
  extends Pick<
    CompareState,
    "goOn" | "hasLeft" | "onAnswering" | "otherCount"
  > {
  comparison: Comparison;
  onSettled: (staysId: RequestId, answer: PairAnswer) => void;
  workspace: RequestWorkspace;
}

function Direction({ onSwap }: { onSwap: (() => void) | undefined }) {
  return (
    <div className="flex shrink-0 items-center justify-center gap-1.5 md:w-22 md:flex-col">
      <ArrowRightIcon
        aria-hidden="true"
        className="text-muted-foreground size-4.5 max-md:rotate-90"
      />
      {onSwap ? (
        <Button onClick={onSwap} size="xs" variant="ghost">
          <ArrowsLeftRightIcon aria-hidden="true" />
          Swap
        </Button>
      ) : null}
    </div>
  );
}

/** In the place of the answers, once there is nothing left to answer. */
function LeftNotice({
  goOn,
  otherCount,
}: Pick<ComparePairProps, "goOn" | "otherCount">) {
  return (
    <Notice
      action={
        <Button onClick={goOn} size="sm" variant="surface">
          {otherCount > 0 ? "Next pair" : "Done"}
        </Button>
      }
    >
      These two were merged, kept apart or removed while you read. They no
      longer wait for an answer.
    </Notice>
  );
}

interface AnswersProps {
  answer: PairAnswer | null;
  canMerge: boolean;
  onAnswer: (answer: PairAnswer) => void;
}

function Answers({ answer, canMerge, onAnswer }: AnswersProps) {
  const isBusy = answer !== null;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <Button
        disabled={isBusy}
        focusableWhenDisabled
        onClick={() => onAnswer("separate")}
        size="md"
        variant="surface"
      >
        {answer === "separate" ? (
          <Spinner size="xs" />
        ) : (
          <ArrowsSplitIcon aria-hidden="true" />
        )}
        Keep separate
      </Button>
      <Text
        className="flex-1 text-end text-pretty max-sm:order-last max-sm:basis-full max-sm:text-start"
        size="label"
        tone="muted"
      >
        {canMerge
          ? "You can undo a merge for 24 hours."
          : "Only admins can merge requests."}
      </Text>
      {canMerge ? (
        <Button
          disabled={isBusy}
          focusableWhenDisabled
          onClick={() => onAnswer("merge")}
          size="md"
          variant="solid"
        >
          {answer === "merge" ? (
            <Spinner size="xs" />
          ) : (
            <GitMergeIcon aria-hidden="true" />
          )}
          Merge requests
        </Button>
      ) : null}
    </div>
  );
}

/** Reflet may change its mind, but only the reader makes another one stay. */
function useDirection(comparison: Comparison) {
  const [{ hasSwapped, staysId }, setChoice] = useState({
    hasSwapped: false,
    staysId: comparison.suggestion.stays,
  });
  const direction = directionOf(comparison, staysId);
  return {
    direction,
    hasSwapped,
    swap: () => setChoice({ hasSwapped: true, staysId: direction.moves._id }),
  };
}

/** Two requests, which way they merge, and what that does. */
export function ComparePair({
  comparison,
  hasLeft,
  onAnswering,
  onSettled,
  workspace,
  ...next
}: ComparePairProps) {
  const [answer, setAnswer] = useState<PairAnswer | null>(null);
  const { keepSeparate, merge } = useSettlePair(comparison);
  const leaveSignal = useLeaveSignal();
  const { direction, hasSwapped, swap } = useDirection(comparison);
  const { moves, stays } = direction;
  const isSuggested = stays._id === comparison.suggestion.stays;

  const settle = async (chosen: PairAnswer) => {
    const signal = leaveSignal();
    setAnswer(chosen);
    onAnswering(true);
    const isDone = await (chosen === "merge"
      ? merge(direction)
      : keepSeparate());
    if (!isDone) {
      setAnswer(null);
      onAnswering(false);
    } else if (!signal.aborted) {
      onSettled(stays._id, chosen);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <div className="flex max-md:flex-col max-md:gap-3">
        <CompareCard
          key={moves._id}
          request={moves}
          slug={workspace.slug}
          stays={false}
        />
        <Direction onSwap={hasLeft ? undefined : swap} />
        <CompareCard
          key={stays._id}
          note={isSuggested ? stayReason(comparison, workspace) : undefined}
          request={stays}
          slug={workspace.slug}
          stays
        />
      </div>
      <p aria-live="polite" className="sr-only">
        {hasSwapped ? `Now “${stays.title}” stays.` : null}
      </p>
      {hasLeft ? (
        <LeftNotice {...next} />
      ) : (
        <>
          <MergeOutcome {...direction} workspace={workspace} />
          <Answers
            answer={answer}
            canMerge={comparison.canMerge}
            onAnswer={settle}
          />
        </>
      )}
    </div>
  );
}
