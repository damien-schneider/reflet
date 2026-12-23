"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { useRef, useState } from "react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { DeleteReplyDialog } from "@/features/feedback/request/thread/delete-reply-dialog";
import { DeletedReply } from "@/features/feedback/request/thread/deleted-reply";
import type { Reply } from "@/features/feedback/request/thread/replies";
import { countAnswers } from "@/features/feedback/request/thread/replies";
import type { AnswerTo } from "@/features/portal/idea/comments/comment-composer";
import { CommentComposer } from "@/features/portal/idea/comments/comment-composer";
import {
  answeredPerson,
  commenterName,
  foldComments,
  publicComments,
} from "@/features/portal/idea/comments/comment-list";
import { IdeaComment } from "@/features/portal/idea/comments/idea-comment";
import type { PortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { countOf } from "@/lib/count-words";

interface CommentsProps {
  comments: readonly Reply[];
  isAdmin: boolean;
  onAnswer: (comment: Reply) => void;
  workspaceName: string;
}

function Comments({
  comments,
  isAdmin,
  onAnswer,
  workspaceName,
}: CommentsProps) {
  const [showsAll, setShowsAll] = useState(false);
  const [doomed, setDoomed] = useState<Reply | null>(null);
  const { hidden, shown } = foldComments(comments, showsAll);
  return (
    <>
      <ol aria-live="polite" className="flex flex-col gap-6">
        {shown.map((comment) => (
          <li key={comment._id}>
            {comment.deletedAt ? (
              <DeletedReply
                deletedAt={comment.deletedAt}
                density="comfortable"
                noun="comment"
                onDelete={
                  comment.canDelete ? () => setDoomed(comment) : undefined
                }
              />
            ) : (
              <IdeaComment
                answers={answeredPerson(comment, comments)}
                comment={comment}
                onDelete={() => setDoomed(comment)}
                onReply={() => onAnswer(comment)}
                workspaceName={workspaceName}
              />
            )}
          </li>
        ))}
      </ol>
      {hidden > 0 ? (
        <Button
          className="-ms-2.5 self-start pointer-coarse:min-h-11"
          onClick={() => setShowsAll(true)}
          variant="ghost"
        >
          Show {hidden} earlier comments
        </Button>
      ) : null}
      <DeleteReplyDialog
        answerCount={doomed ? countAnswers(doomed._id, comments) : 0}
        isAdmin={isAdmin}
        noun="comment"
        onClose={() => setDoomed(null)}
        reply={doomed}
      />
    </>
  );
}

const headingFor = (comments: readonly Reply[] | undefined): string => {
  const count = comments?.filter(({ deletedAt }) => !deletedAt).length ?? 0;
  return count === 0 ? "Comments" : countOf(count, "comment");
};

export function IdeaDiscussion({
  feedbackId,
  replies,
  viewer,
  workspaceName,
}: {
  feedbackId: Reply["feedbackId"];
  replies: readonly Reply[] | undefined;
  viewer: PortalViewer;
  workspaceName: string;
}) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [answerTo, setAnswerTo] = useState<AnswerTo | null>(null);
  const comments = replies && publicComments(replies);
  return (
    <>
      <section
        aria-labelledby="idea-comments"
        className="mt-8 mb-6 flex flex-col gap-5"
      >
        <Heading id="idea-comments" level={2} size="heading-3">
          {headingFor(comments)}
        </Heading>
        {comments === undefined ? (
          <ListSkeleton label="Loading comments" rows={2} shape="message" />
        ) : null}
        {comments?.length === 0 ? (
          <Text as="p" tone="muted">
            Nobody has said anything yet. Tell the {workspaceName} team how you
            would use this.
          </Text>
        ) : null}
        {comments && comments.length > 0 ? (
          <Comments
            comments={comments}
            isAdmin={viewer.kind === "person" && viewer.isAdmin}
            onAnswer={(comment) => {
              setAnswerTo({ id: comment._id, name: commenterName(comment) });
              inputRef.current?.focus();
            }}
            workspaceName={workspaceName}
          />
        ) : null}
      </section>
      <CommentComposer
        answerTo={answerTo}
        feedbackId={feedbackId}
        inputRef={inputRef}
        onAnswerToChange={setAnswerTo}
        viewer={viewer}
        workspaceName={workspaceName}
      />
    </>
  );
}
