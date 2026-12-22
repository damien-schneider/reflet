"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { ArrowLeft, GithubLogo, PushPin } from "@phosphor-icons/react";
import Link from "next/link";
import { CommentTimestamp } from "@/features/feedback/components/feedback-detail/comment-meta";

interface FeedbackHeaderProps {
  createdAt: number;
  githubIssue: { number: number; url: string } | null;
  isCreatingGithubIssue: boolean;
  isPinned: boolean;
  onCreateGithubIssue?: () => void;
  orgSlug: string;
  title: string;
}

/**
 * Page chrome only. Votes, status, tags and assignee live in the metadata bar
 * below, and the editable title lives in the content section.
 */
export function FeedbackHeader({
  orgSlug,
  title,
  isPinned,
  createdAt,
  githubIssue,
  isCreatingGithubIssue,
  onCreateGithubIssue,
}: FeedbackHeaderProps) {
  return (
    <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-6 py-3 text-sm">
      <Link
        className="hover:text-foreground inline-flex items-center"
        href={`/dashboard/${orgSlug}`}
      >
        <ArrowLeft aria-hidden className="mr-2 size-4" />
        Back to feedback
      </Link>
      <h1 className="sr-only">{title}</h1>
      {isPinned && (
        <span className="text-primary flex items-center gap-1">
          <PushPin aria-hidden className="size-4" weight="fill" />
          Pinned
        </span>
      )}
      <CommentTimestamp createdAt={createdAt} />
      <GithubIssueLink
        githubIssue={githubIssue}
        isCreating={isCreatingGithubIssue}
        onCreate={onCreateGithubIssue}
      />
    </div>
  );
}

function GithubIssueLink({
  githubIssue,
  isCreating,
  onCreate,
}: {
  githubIssue: { number: number; url: string } | null;
  isCreating: boolean;
  onCreate?: () => void;
}) {
  if (githubIssue) {
    return (
      <a
        className="hover:text-foreground flex items-center gap-1"
        href={githubIssue.url}
        rel="noopener noreferrer"
        target="_blank"
      >
        <GithubLogo aria-hidden className="size-4" />
        <span className="tabular-nums">GitHub issue #{githubIssue.number}</span>
      </a>
    );
  }
  if (!onCreate) {
    return null;
  }
  return (
    <Button
      disabled={isCreating}
      onClick={onCreate}
      size="xs"
      variant="surface"
    >
      <GithubLogo aria-hidden className="size-3.5" />
      {isCreating ? "Creating issue…" : "Send to GitHub"}
    </Button>
  );
}
