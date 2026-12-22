"use client";

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@ctrl-ui/react/ui/empty";
import { Separator } from "@ctrl-ui/react/ui/separator";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { MarkdownRenderer } from "@/components/ui/tiptap/markdown-renderer";
import { FeedbackMetadataBar } from "@/features/feedback/components/feedback-detail/feedback-metadata-bar";
import { PublicFeedbackComments } from "./public-feedback-comments";
import { PublicFeedbackHeader } from "./public-feedback-header";

interface PublicFeedbackDetailContentProps {
  feedbackId: Id<"feedback">;
  isAdmin: boolean;
  organizationId: Id<"organizations">;
}

export function DetailSkeleton() {
  return (
    <div aria-busy="true" className="space-y-2 p-6">
      <span className="sr-only">Loading feedback…</span>
      <Skeleton className="h-7 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
    </div>
  );
}

export function FeedbackNotFound() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>Feedback not found</EmptyTitle>
        <EmptyDescription>
          It may have been deleted, or the link is wrong.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

export function PublicFeedbackDetailContent({
  feedbackId,
  organizationId,
  isAdmin,
}: PublicFeedbackDetailContentProps) {
  const feedback = useQuery(api.feedback.queries.get, { id: feedbackId });

  if (feedback === undefined) {
    return <DetailSkeleton />;
  }

  // A feedback id from another organization must not render under this
  // organization's name, logo and domain.
  if (!feedback || feedback.organizationId !== organizationId) {
    return <FeedbackNotFound />;
  }

  return (
    <article className="flex flex-col">
      <PublicFeedbackHeader
        commentCount={feedback.commentCount}
        createdAt={feedback.createdAt}
        title={feedback.title}
      />
      <FeedbackMetadataBar feedback={feedback} isAdmin={isAdmin} />
      <div className="p-6">
        {feedback.description.trim() && (
          <>
            <section aria-labelledby="feedback-description">
              <h2
                className="mb-2 text-sm font-medium"
                id="feedback-description"
              >
                Description
              </h2>
              <MarkdownRenderer
                className="text-muted-foreground max-w-prose text-pretty"
                content={feedback.description}
              />
            </section>
            <Separator className="my-6" />
          </>
        )}
        <PublicFeedbackComments feedbackId={feedbackId} />
      </div>
    </article>
  );
}
