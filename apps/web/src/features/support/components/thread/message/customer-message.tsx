import { AttachmentList } from "@/components/message/attachment-list";
import { Message } from "@/components/message/message";
import { MessageTime } from "@/components/message/message-time";
import { PersonAvatar } from "@/components/person/person-avatar";
import type { SupportMessage } from "@/features/support/components/thread/message/message-content";
import { MessageContent } from "@/features/support/components/thread/message/message-content";
import type { Reaction } from "@/features/support/components/thread/message/reactions";
import {
  QuickReaction,
  ReactionList,
} from "@/features/support/components/thread/message/reactions";
import type { ThreadTeam } from "@/features/support/components/thread/thread-messages";
import type { Person } from "@/lib/person";

const customerOf = ({
  isOwnMessage,
  sender,
}: Pick<SupportMessage, "isOwnMessage" | "sender">): Person => ({
  avatarUrl: sender?.image,
  email: sender?.email,
  name: sender?.name ?? (isOwnMessage ? "You" : undefined),
});

interface CustomerMessageProps {
  className?: string;
  message: SupportMessage;
  /** Left out for people without an account: they may read, not react. */
  onReact?: (emoji: string) => void;
  reactions: readonly Reaction[];
  team: ThreadTeam;
}

/** Somebody without an account is "You", not a person called Y. */
const NO_FACE = <PersonAvatar person={{}} size={36} />;

const markOf = ({ sender }: SupportMessage, team: ThreadTeam | null) => {
  if (team) {
    return team.mark;
  }
  return sender?.name ? undefined : NO_FACE;
};

/** One message as the customer sees it: theirs, or the team's answer. */
export function CustomerMessage({
  className,
  message,
  onReact,
  reactions,
  team,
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
      affiliation={isTeam ? message.sender?.name : undefined}
      attached={
        hasExtras ? (
          <div className="flex flex-col gap-2">
            <AttachmentList attachments={message.attachments} />
            <ReactionList onToggle={onReact} reactions={reactions} />
          </div>
        ) : undefined
      }
      author={isTeam ? { name: team.name } : customerOf(message)}
      avatar={markOf(message, isTeam ? team : null)}
      card={isTeam ? team.card : undefined}
      className={className}
      density="comfortable"
      time={<MessageTime format="clock" sentAt={message.createdAt} />}
      tone={isTeam ? "team" : "customer"}
    >
      <MessageContent message={message} />
    </Message>
  );
}
