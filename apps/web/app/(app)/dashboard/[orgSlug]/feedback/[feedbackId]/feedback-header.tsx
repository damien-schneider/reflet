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
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-6 py-3 text-muted-foreground text-sm">
      <Link
        className="inline-flex items-center hover:text-foreground"
        href={`/dashboard/${orgSlug}`}
      >
        <ArrowLeft aria-hidden className="mr-2 size-4" />
        Back to feedback
      </Link>
      <h1 className="sr-only">{title}</h1>
      {isPinned && (
        <span className="flex items-center gap-1 text-primary">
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
        className="flex items-center gap-1 hover:text-foreground"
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
