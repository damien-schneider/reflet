"use client";

import { AskCard } from "@/features/homepage/components/hero/play/cards/ask-card";
import { ReleaseCard } from "@/features/homepage/components/hero/play/cards/release-card";
import { SurveyCard } from "@/features/homepage/components/hero/play/cards/survey-card";
import { VoteCard } from "@/features/homepage/components/hero/play/cards/vote-card";
import type {
  PlayAction,
  PlayState,
} from "@/features/homepage/components/hero/play/play-state";
import {
  surveyOf,
  votesOf,
} from "@/features/homepage/components/hero/play/play-state";

interface MomentCardProps {
  act: (action: PlayAction) => void;
  state: PlayState;
}

export function MomentCard({ act, state }: MomentCardProps) {
  const { ownQuestion } = state;
  switch (state.moment) {
    case "ask":
      return (
        <AskCard
          draft={state.draft}
          onAsk={() => act({ type: "ask" })}
          onWrite={(draft) => act({ draft, type: "write" })}
          ownQuestion={ownQuestion}
        />
      );
    case "vote":
      return (
        <VoteCard
          isVoted={state.isVoted}
          onRecruit={() => act({ type: "recruit" })}
          onVote={(isVoted) => act({ isVoted, type: "vote" })}
          ownQuestion={ownQuestion}
          votes={votesOf(state)}
        />
      );
    case "ship":
      return <ReleaseCard ownQuestion={ownQuestion} votes={votesOf(state)} />;
    default:
      return (
        <SurveyCard
          {...surveyOf(state)}
          onRate={(rating) => act({ rating, type: "rate" })}
          ownQuestion={ownQuestion}
          rating={state.rating}
        />
      );
  }
}
