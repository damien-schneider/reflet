import { TrashIcon } from "@phosphor-icons/react";
import { MessageEvent } from "@/components/message/message-event";
import type { MessageDensity } from "@/components/message/message-head";
import { MessageTime } from "@/components/message/message-time";
import { ReplyAction } from "@/features/feedback/request/thread/reply-actions";

interface DeletedReplyProps {
  deletedAt: number;
  density?: MessageDensity;
  /** What the page calls it. The portal says "comment". */
  noun?: "comment" | "reply";
  /** Left out for people who may not remove the answers to it. */
  onDelete?: () => void;
}

/** The empty place of a reply that was answered before its author took it back. */
export function DeletedReply({
  deletedAt,
  density,
  noun = "reply",
  onDelete,
}: DeletedReplyProps) {
  return (
    <MessageEvent
      actions={
        onDelete ? (
          <ReplyAction label="Delete the answers to it too" onClick={onDelete}>
            <TrashIcon aria-hidden="true" />
          </ReplyAction>
        ) : undefined
      }
      density={density}
      icon={<TrashIcon />}
      time={<MessageTime sentAt={deletedAt} />}
    >
      {noun === "comment" ? "Comment deleted" : "Reply deleted"}
    </MessageEvent>
  );
}
