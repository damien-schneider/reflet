"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useId, useState } from "react";
import { GroupHead } from "@/components/list/group-head";
import { repliesText } from "@/components/request/replies-text";
import { DeleteReplyDialog } from "@/features/feedback/request/thread/delete-reply-dialog";
import { DeletedReply } from "@/features/feedback/request/thread/deleted-reply";
import type { Reply } from "@/features/feedback/request/thread/replies";
import {
  answeredName,
  countAnswers,
  foldReplies,
} from "@/features/feedback/request/thread/replies";
import { ReplyItem } from "@/features/feedback/request/thread/reply-item";
import { firstNameOf } from "@/features/feedback/workspace/request-person";
import type {
  RequestDetail,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";

interface RequestThreadProps {
  onReplyTo: (reply: Reply) => void;
  request: RequestDetail;
  workspace: RequestWorkspace;
}

function ThreadSkeleton() {
  return (
    <div className="flex flex-col gap-5" role="status">
      <span className="sr-only">Loading replies</span>
      {["first", "second"].map((row) => (
        <div aria-hidden="true" className="flex gap-3" key={row}>
          <Skeleton className="size-7" shape="circle" />
          <div className="flex flex-1 flex-col gap-2 pt-1.5">
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ThreadList({
  onReplyTo,
  replies,
  request,
  workspace,
}: RequestThreadProps & { replies: readonly Reply[] }) {
  const [showsAll, setShowsAll] = useState(false);
  const [doomed, setDoomed] = useState<Reply | null>(null);
  const { hidden, shown } = foldReplies(replies, showsAll);
  return (
    <>
      <ol aria-live="polite" className="flex flex-col gap-5">
        {shown.map((reply) => (
          <li key={reply._id}>
            {reply.deletedAt ? (
              <DeletedReply
                deletedAt={reply.deletedAt}
                onDelete={reply.canDelete ? () => setDoomed(reply) : undefined}
              />
            ) : (
              <ReplyItem
                answers={answeredName(reply, replies)}
                askerName={firstNameOf(request.author)}
                onDelete={() => setDoomed(reply)}
                onReply={() => onReplyTo(reply)}
                reply={reply}
                workspace={workspace}
              />
            )}
          </li>
        ))}
      </ol>
      {hidden > 0 ? (
        <Button
          className="ms-7.5 self-start"
          onClick={() => setShowsAll(true)}
          variant="quiet"
        >
          Show {hidden} earlier
        </Button>
      ) : null}
      <DeleteReplyDialog
        answerCount={doomed ? countAnswers(doomed._id, replies) : 0}
        isAdmin={workspace.isAdmin}
        onClose={() => setDoomed(null)}
        reply={doomed}
      />
    </>
  );
}

/** What people and the team said since, latest first. */
export function RequestThread(props: RequestThreadProps) {
  const headId = useId();
  const replies = useQuery(api.feedback.comments.list, {
    feedbackId: props.request._id,
    sortBy: "newest",
  });
  if (replies === undefined) {
    return <ThreadSkeleton />;
  }
  if (replies.length === 0) {
    return (
      <Text size="label" tone="muted">
        No replies yet.
      </Text>
    );
  }
  return (
    <section aria-labelledby={headId} className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <GroupHead id={headId} label={repliesText(props.request)} />
        {replies.length > 1 ? (
          <Text as="span" size="label" tone="muted">
            newest first
          </Text>
        ) : null}
      </div>
      <ThreadList {...props} replies={replies} />
    </section>
  );
}
