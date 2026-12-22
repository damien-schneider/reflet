"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Toggle } from "@ctrl-ui/react/ui/toggle";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { SupportCredential } from "@reflet/backend/convex/support/access";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { convexErrorMessage } from "@/lib/convex-error-message";

type MessageId = Id<"supportMessages">;
export type Reaction = FunctionReturnType<
  typeof api.support.messages.listReactions
>[number]["reactions"][number];

const QUICK_REACTION = "👍";
const NO_REACTIONS: Reaction[] = [];

interface ReactionsOptions {
  conversationId: Id<"supportConversations">;
  credential?: SupportCredential;
}

/** Reactions of a whole thread, loaded once for all of its messages. */
export function useReactions(options: ReactionsOptions) {
  const rows = useQuery(api.support.messages.listReactions, options);
  const add = useMutation(api.support.messages.addReaction);
  const remove = useMutation(api.support.messages.removeReaction);
  const reactionsOf = (messageId: MessageId): Reaction[] =>
    rows?.find((row) => row.messageId === messageId)?.reactions ?? NO_REACTIONS;

  const toggle = async (messageId: MessageId, emoji: string) => {
    const isMine = reactionsOf(messageId).some(
      (reaction) => reaction.emoji === emoji && reaction.reactedByViewer
    );
    try {
      await (isMine ? remove({ messageId }) : add({ emoji, messageId }));
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t change the reaction. Try again.")
      );
    }
  };

  return { reactionsOf, toggle };
}

interface ReactionListProps {
  /** Left out for people who may read but not react. */
  onToggle?: (emoji: string) => void;
  reactions: readonly Reaction[];
}

export function ReactionList({ onToggle, reactions }: ReactionListProps) {
  if (reactions.length === 0) {
    return null;
  }
  return (
    <ul aria-label="Reactions" className="flex flex-wrap gap-1">
      {reactions.map(({ count, emoji, reactedByViewer }) => (
        <li key={emoji}>
          <Toggle
            aria-label={`${emoji} ${count}`}
            disabled={!onToggle}
            onPressedChange={() => onToggle?.(emoji)}
            pressed={reactedByViewer}
            size="xs"
            value={emoji}
          >
            <span aria-hidden="true">{emoji}</span>
            <Text as="span" numeric size="caption">
              {count}
            </Text>
          </Toggle>
        </li>
      ))}
    </ul>
  );
}

/** For the corner of a message nobody reacted to yet. */
export function QuickReaction({
  onReact,
}: {
  onReact: (emoji: string) => void;
}) {
  return (
    <Button
      aria-label={`React with ${QUICK_REACTION}`}
      iconOnly
      onClick={() => onReact(QUICK_REACTION)}
      size="sm"
      variant="ghost"
    >
      <span aria-hidden="true">{QUICK_REACTION}</span>
    </Button>
  );
}
