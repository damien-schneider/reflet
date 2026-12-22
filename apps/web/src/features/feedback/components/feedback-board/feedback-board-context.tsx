"use client";

import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { ReactNode } from "react";
import { createContext, useContext } from "react";

interface FeedbackBoardContextValue {
  isAdmin: boolean;
  onFeedbackClick: (feedbackId: string) => void;
  onVote: (feedbackId: Id<"feedback">, voteType: "upvote" | "downvote") => void;
  primaryColor?: string;
  statuses: Array<{
    _id: Id<"organizationStatuses">;
    name: string;
    color: string;
  }>;
}

const FeedbackBoardContext = createContext<FeedbackBoardContextValue | null>(
  null
);

export function useFeedbackBoard(): FeedbackBoardContextValue {
  const context = useContext(FeedbackBoardContext);
  if (!context) {
    throw new Error(
      "useFeedbackBoard must be used within a FeedbackBoardProvider"
    );
  }
  return context;
}

interface FeedbackBoardProviderProps extends FeedbackBoardContextValue {
  children: ReactNode;
}

export function FeedbackBoardProvider({
  children,
  ...value
}: FeedbackBoardProviderProps) {
  return <FeedbackBoardContext value={value}>{children}</FeedbackBoardContext>;
}
