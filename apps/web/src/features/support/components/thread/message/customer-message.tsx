import { AttachmentList } from "@/components/message/attachment-list";
import { Message } from "@/components/message/message";
import { MessageTime } from "@/components/message/message-time";
import type { SupportMessage } from "@/features/support/components/thread/message/message-content";
import { MessageContent } from "@/features/support/components/thread/message/message-content";
import type { Reaction } from "@/features/support/components/thread/message/reactions";
import {
  QuickReaction,
  ReactionList,
} from "@/features/support/components/thread/message/reactions";
import type { Person } from "@/lib/person";

const authorOf = ({
  isOwnMessage,
  sender,
}: Pick<SupportMessage, "isOwnMessage" | "sender">): Person => ({
  avatarUrl: sender?.image,
  email: sender?.email,
  name: isOwnMessage ? "You" : sender?.name,
});

interface CustomerMessageProps {
  className?: string;
  message: SupportMessage;
  /** Left out for people without an account: they may read, not react. */
  onReact?: (emoji: string) => void;
  reactions: readonly Reaction[];
}

/** One message as the customer sees it: theirs, or somebody from the team. */
export function CustomerMessage({
  className,
  message,
  onReact,
  reactions,
}: CustomerMessageProps) {
  const isTeam = message.senderType === "admin";
  const hasExtras = message.attachments.length > 0 || reactions.length > 0;
  return (
    <Message
      actions={
        onReact && reactions.length === 0 ? (
          <QuickReaction onReact={onReact} />
        ) : undefined
      }
      affiliation={isTeam ? "Support" : undefined}
      attached={
        hasExtras ? (
          <div className="flex flex-col gap-2">
            <AttachmentList attachments={message.attachments} />
            <ReactionList onToggle={onReact} reactions={reactions} />
          </div>
        ) : undefined
      }
      author={authorOf(message)}
      className={className}
      density="comfortable"
      time={<MessageTime format="clock" sentAt={message.createdAt} />}
      tone={isTeam ? "team" : "customer"}
    >
      <MessageContent message={message} />
    </Message>
  );
}
