"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { useState } from "react";
import { AttachmentList } from "@/components/message/attachment-list";
import { Message } from "@/components/message/message";
import { MessageTime } from "@/components/message/message-time";
import { WrittenText } from "@/components/written/written-text";
import { picturesOf } from "@/features/feedback/request/thread/pictures";
import type { Reply } from "@/features/feedback/request/thread/replies";
import {
  isEdited,
  replyAffiliation,
  replyAuthor,
  replyTone,
} from "@/features/feedback/request/thread/replies";
import { ReplyActions } from "@/features/feedback/request/thread/reply-actions";
import { ReplyEditor } from "@/features/feedback/request/thread/reply-editor";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";
import { PersonProfileCard } from "@/features/people/person-profile-card";
import { personName } from "@/lib/person";

interface ReplyItemProps {
  /** The first name of the person this reply answers. */
  answers: string | null;
  /** The person who asked, whom a note is kept from. */
  askerName: string | null;
  onDelete: () => void;
  onReply: () => void;
  reply: Reply;
  workspace: RequestWorkspace;
}

function ReplyWords({
  answers,
  reply,
}: Pick<ReplyItemProps, "answers" | "reply">) {
  return (
    <>
      {answers ? (
        <Text as="span" className="mb-0.5 block" size="caption" tone="muted">
          In reply to {answers}
        </Text>
      ) : null}
      {reply.body ? (
        <WrittenText
          headingLevel={3}
          keepsLines
          size="body"
          text={reply.body}
        />
      ) : null}
    </>
  );
}

export function ReplyItem({
  answers,
  askerName,
  onDelete,
  onReply,
  reply,
  workspace,
}: ReplyItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const author = replyAuthor(reply);
  const name = personName(author);
  const card =
    reply.kind === "cli" ? undefined : (
      <PersonProfileCard
        known={{
          person: author,
          ref: { commentId: reply._id },
          trust: reply.kind === "visitor" ? "visitor" : "portal",
        }}
        organizationId={workspace.id}
      />
    );
  return (
    <Message
      actions={
        isEditing ? undefined : (
          <ReplyActions
            name={name}
            onDelete={reply.canDelete ? onDelete : undefined}
            onEdit={reply.canEdit ? () => setIsEditing(true) : undefined}
            onReply={onReply}
          />
        )
      }
      affiliation={replyAffiliation(reply, workspace.name)}
      attached={
        reply.attachments.length > 0 ? (
          <AttachmentList attachments={picturesOf(reply.attachments)} />
        ) : undefined
      }
      author={author}
      card={card}
      hiddenFrom={askerName}
      time={
        <>
          <MessageTime sentAt={reply.createdAt} />
          {isEdited(reply) ? ", edited" : null}
        </>
      }
      tone={replyTone(reply)}
    >
      {isEditing ? (
        <ReplyEditor onDone={() => setIsEditing(false)} reply={reply} />
      ) : (
        <ReplyWords answers={answers} reply={reply} />
      )}
    </Message>
  );
}
