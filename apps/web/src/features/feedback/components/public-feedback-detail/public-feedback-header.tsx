import { Calendar, Chat } from "@phosphor-icons/react";
import { CommentTimestamp } from "../feedback-detail/comment-meta";

interface PublicFeedbackHeaderProps {
  commentCount: number;
  createdAt: number;
  title: string;
}

export function PublicFeedbackHeader({
  title,
  createdAt,
  commentCount,
}: PublicFeedbackHeaderProps) {
  return (
    <header className="min-w-0 border-b p-6">
      <h1 className="text-xl font-semibold text-balance break-words">
        {title}
      </h1>
      <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-3 text-sm">
        <span className="flex items-center gap-1">
          <Calendar aria-hidden className="size-3.5" />
          <CommentTimestamp createdAt={createdAt} />
        </span>
        <span className="flex items-center gap-1 tabular-nums">
          <Chat aria-hidden className="size-3.5" />
          {commentCount} {commentCount === 1 ? "comment" : "comments"}
        </span>
      </div>
    </header>
  );
}
