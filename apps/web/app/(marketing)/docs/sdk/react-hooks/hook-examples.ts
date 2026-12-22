export const PROVIDER = `"use client";

import type { ReactNode } from "react";
import { RefletProvider } from "reflet-sdk/react";

interface FeedbackProviderProps {
  children: ReactNode;
  userToken?: string;
}

export function FeedbackProvider({
  children,
  userToken,
}: FeedbackProviderProps) {
  return (
    <RefletProvider publicKey="fb_pub_xxx" userToken={userToken}>
      {children}
    </RefletProvider>
  );
}`;

export const QUERY = `"use client";

import { useFeedbackList } from "reflet-sdk/react";

export function LatestRequests() {
  const { data, error, refetch } = useFeedbackList({
    limit: 20,
    sortBy: "newest",
  });

  if (error) {
    return (
      <div role="alert">
        <p>{error.message}</p>
        <button onClick={() => refetch()} type="button">
          Try again
        </button>
      </div>
    );
  }
  if (!data) {
    return <p>Loading</p>;
  }
  if (data.items.length === 0) {
    return <p>No requests yet.</p>;
  }
  return (
    <ul>
      {data.items.map((item) => (
        <li key={item.id}>{item.title}</li>
      ))}
    </ul>
  );
}`;

export const MUTATION = `"use client";

import { useFeedbackList, useVote } from "reflet-sdk/react";

export function VoteList() {
  const { data, refetch } = useFeedbackList({ sortBy: "votes" });
  const { error, isLoading, mutate } = useVote();

  const handleVote = async (feedbackId: string) => {
    try {
      await mutate({ feedbackId });
      await refetch();
    } catch {
      // The hook keeps the error, shown below.
    }
  };

  return (
    <section>
      {error ? <p role="alert">{error.message}</p> : null}
      <ul>
        {data?.items.map(({ hasVoted, id, title, voteCount }) => (
          <li key={id}>
            {title}
            <button
              aria-pressed={hasVoted}
              disabled={isLoading}
              onClick={() => handleVote(id)}
              type="button"
            >
              Vote ({voteCount})
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}`;

export const QUERIES = [
  [
    "useFeedbackList(options?)",
    "`{ items, total, hasMore }`. Takes the filters of `list()`, and `enabled`.",
  ],
  ["useFeedback(feedbackId)", "One request. Pass `undefined` to wait."],
  [
    "useComments(feedbackId, sortBy?)",
    "Comments with their replies. Pass `undefined` to wait.",
  ],
  ["useRoadmap()", "The stages of your roadmap with their requests."],
  ["useChangelog(limit?)", "Published releases with their requests."],
  ["useOrganizationConfig()", "Name, color, public tags and stages."],
  [
    "useUnreadChangelogCount(publicKey)",
    "`{ unreadCount, markAsRead }`, remembered in this browser.",
  ],
] as const;

export const MUTATIONS = [
  [
    "useCreateFeedback()",
    "`mutate({ title, description, context? })` returns `{ feedbackId, isApproved }`.",
  ],
  [
    "useVote()",
    "`mutate({ feedbackId, type? })` returns `{ voted, voteCount }`.",
  ],
  ["useAddComment()", "`mutate({ feedbackId, body, parentId? })`."],
  [
    "useSubscription()",
    "`subscribe(feedbackId)` and `unsubscribe(feedbackId)`, with `isLoading` and `error`. It has no `mutate`.",
  ],
] as const;
