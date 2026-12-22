"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { useState } from "react";
import { AttachmentList } from "@/components/message/attachment-list";
import { Message } from "@/components/message/message";
import { MessageTime } from "@/components/message/message-time";
import { WrittenText } from "@/components/written/written-text";
import { picturesOf } from "@/features/feedback/request/thread/pictures";
import type { Reply } from "@/features/feedback/request/thread/replies";
import { isEdited } from "@/features/feedback/request/thread/replies";
import { ReplyActions } from "@/features/feedback/request/thread/reply-actions";
import { ReplyEditor } from "@/features/feedback/request/thread/reply-editor";
import { portalPerson } from "@/features/portal/lib/portal-person";
import { personName } from "@/lib/person";

interface IdeaCommentProps {
  /** The person this comment answers. */
  answers: string | null;
  comment: Reply;
  onDelete: () => void;
  onReply: () => void;
  workspaceName: string;
}

function CommentWords({
  answers,
  comment,
}: Pick<IdeaCommentProps, "answers" | "comment">) {
  return (
    <>
      {answers ? (
        <Text as="span" className="mb-0.5 block" size="label" tone="muted">
          In reply to {answers}
        </Text>
      ) : null}
      {comment.body ? (
        <WrittenText headingLevel={3} keepsLines text={comment.body} />
      ) : null}
    </>
  );
}

/** What somebody said about an idea. The team answers under its own name. */
export function IdeaComment({
  answers,
  comment,
  onDelete,
  onReply,
  workspaceName,
}: IdeaCommentProps) {
  const [isEditing, setIsEditing] = useState(false);
  const author = portalPerson(comment.author);
  const isTeam = comment.isTeam || comment.isOfficial;
  return (
    <Message
      actions={
        isEditing ? undefined : (
          <ReplyActions
            name={personName(author)}
            noun="comment"
            onDelete={comment.canDelete ? onDelete : undefined}
            onEdit={comment.canEdit ? () => setIsEditing(true) : undefined}
            onReply={onReply}
          />
        )
      }
      affiliation={isTeam ? `${workspaceName} team` : undefined}
      attached={
        comment.attachments.length > 0 ? (
          <AttachmentList attachments={picturesOf(comment.attachments)} />
        ) : undefined
      }
      author={author}
      density="comfortable"
      time={
        <>
          <MessageTime sentAt={comment.createdAt} />
          {isEdited(comment) ? ", edited" : null}
        </>
      }
      tone={isTeam ? "team" : "customer"}
    >
      {isEditing ? (
        <ReplyEditor
          noun="comment"
          onDone={() => setIsEditing(false)}
          reply={comment}
        />
      ) : (
        <CommentWords answers={answers} comment={comment} />
      )}
    </Message>
  );
}
