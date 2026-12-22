"use client";

import { Badge } from "@ctrl-ui/react/ui/badge";
import { Button } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { toast } from "@ctrl-ui/react/ui/toast";
import { PaperPlaneRight } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import { MarkdownRenderer } from "@/components/ui/tiptap/markdown-renderer";
import { useAuthGuard } from "@/hooks/use-auth-guard";
import {
  CommentAvatar,
  CommentTimestamp,
} from "../feedback-detail/comment-meta";

interface CommentAuthor {
  email?: string;
  image?: string;
  name?: string;
}

interface Comment {
  _id: string;
  author?: CommentAuthor;
  body: string;
  createdAt: number;
  isOfficial?: boolean;
  parentId?: string;
}

function buildRepliesMap(comments: Comment[]) {
  const repliesMap = new Map<string, Comment[]>();
  for (const c of comments) {
    if (c.parentId) {
      const existing = repliesMap.get(c.parentId) ?? [];
      existing.push(c);
      repliesMap.set(c.parentId, existing);
    }
  }
  return repliesMap;
}

export function PublicFeedbackComments({
  feedbackId,
}: {
  feedbackId: Id<"feedback">;
}) {
  const comments = useQuery(api.feedback.comments.list, { feedbackId });
  const { isAuthenticated, guard } = useAuthGuard({
    message: "Sign in to comment on this feedback",
  });

  return (
    <section aria-labelledby="feedback-discussion">
      <h2 className="mb-4 text-sm font-medium" id="feedback-discussion">
        Discussion
      </h2>

      {isAuthenticated ? (
        <CommentComposer feedbackId={feedbackId} />
      ) : (
        <Button
          className="mb-6 w-full"
          onClick={() => guard(() => undefined)}
          variant="surface"
        >
          Sign in to leave a comment
        </Button>
      )}

      <CommentsBody comments={comments} />
    </section>
  );
}

function CommentComposer({ feedbackId }: { feedbackId: Id<"feedback"> }) {
  const createComment = useMutation(api.feedback.comments.create);
  const [body, setBody] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const canSubmit = Boolean(body.trim()) && !isSubmitting;

  const submit = async () => {
    if (!canSubmit) {
      return;
    }
    setIsSubmitting(true);
    try {
      await createComment({ body: body.trim(), feedbackId });
      setBody("");
    } catch {
      toast.error("Couldn’t post your comment. Try again.");
    }
    setIsSubmitting(false);
  };

  useHotkeys(
    "mod+enter",
    submit,
    { enabled: canSubmit, enableOnFormTags: true },
    [body, isSubmitting]
  );

  return (
    <div className="mb-6 space-y-2">
      <Textarea
        aria-label="Comment"
        onChange={(e) => setBody(e.target.value)}
        placeholder="Write a comment…"
        rows={3}
        value={body}
      />
      <div className="flex items-center justify-end gap-2">
        <span className="text-muted-foreground mr-auto hidden text-xs pointer-fine:inline">
          <kbd className="font-sans">⌘ Enter</kbd> to post
        </span>
        <Button
          disabled={!canSubmit}
          onClick={submit}
          size="sm"
          tone="primary"
          variant="solid"
        >
          <PaperPlaneRight aria-hidden className="size-3.5" />
          {isSubmitting ? "Posting…" : "Post"}
        </Button>
      </div>
    </div>
  );
}

function CommentsSkeleton() {
  return (
    <div aria-busy="true" className="space-y-4">
      <span className="sr-only">Loading comments…</span>
      {[1, 2].map((i) => (
        <div className="flex gap-3" key={i}>
          <Skeleton className="size-8 shrink-0" shape="circle" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

function CommentsBody({ comments }: { comments: Comment[] | undefined }) {
  if (comments === undefined) {
    return <CommentsSkeleton />;
  }

  const topLevelComments = comments.filter((c) => !c.parentId);
  if (topLevelComments.length === 0) {
    return (
      <p className="text-muted-foreground py-8 text-center text-sm">
        No comments yet.
      </p>
    );
  }

  const repliesMap = buildRepliesMap(comments);
  return (
    <div className="space-y-4">
      {topLevelComments.map((comment) => (
        <PublicCommentItem
          comment={comment}
          key={comment._id}
          repliesMap={repliesMap}
        />
      ))}
    </div>
  );
}

function PublicCommentItem({
  comment,
  repliesMap,
  isReply = false,
}: {
  comment: Comment;
  repliesMap: Map<string, Comment[]>;
  isReply?: boolean;
}) {
  const replies = repliesMap.get(comment._id) ?? [];
  const authorName = comment.author?.name || comment.author?.email;

  return (
    <div className="group flex gap-3">
      <CommentAvatar
        image={comment.author?.image}
        isReply={isReply}
        name={authorName || "?"}
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium">
            {authorName || "Anonymous"}
          </span>
          {comment.isOfficial && <Badge size="sm">Official</Badge>}
          <CommentTimestamp createdAt={comment.createdAt} />
        </div>

        <MarkdownRenderer
          className="mt-1 text-sm leading-relaxed text-pretty"
          content={comment.body}
        />

        {replies.length > 0 && (
          <div className="border-border mt-4 space-y-3 border-l-2 pl-4">
            {replies.map((reply) => (
              <PublicCommentItem
                comment={reply}
                isReply
                key={reply._id}
                repliesMap={repliesMap}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
