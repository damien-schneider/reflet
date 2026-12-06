"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@ctrl-ui/react/ui/empty";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useQuery } from "convex/react";
import Link from "next/link";
import { use } from "react";
import { OrgNotFound } from "@/features/dashboard/components/org-not-found";
import { FeedbackDetailSections } from "@/features/feedback/components/feedback-detail/feedback-detail-drawer";
import { FeedbackMetadataBar } from "@/features/feedback/components/feedback-detail/feedback-metadata-bar";
import { useCreateGithubIssue } from "@/features/github/hooks/use-create-github-issue";
import { FeedbackHeader } from "./feedback-header";

export default function FeedbackDetailPage({
  params,
}: {
  params: Promise<{ orgSlug: string; feedbackId: Id<"feedback"> }>;
}) {
  const { orgSlug, feedbackId } = use(params);
  const org = useQuery(api.organizations.queries.getBySlug, { slug: orgSlug });

  if (org === undefined) {
    return <FeedbackDetailSkeleton />;
  }

  if (org === null || org.role === null) {
    return <OrgNotFound />;
  }

  return <FeedbackDetail feedbackId={feedbackId} org={org} orgSlug={orgSlug} />;
}

function FeedbackDetail({
  feedbackId,
  org,
  orgSlug,
}: {
  feedbackId: Id<"feedback">;
  org: MemberOrganization;
  orgSlug: string;
}) {
  const feedback = useQuery(api.feedback.queries.get, { id: feedbackId });
  const isAdmin = org.role === "admin" || org.role === "owner";
  const { isCreatingGithubIssue, onCreateGithubIssue } = useCreateGithubIssue({
    feedbackId,
    organizationId: isAdmin ? org._id : undefined,
  });

  if (feedback === null) {
    return <FeedbackNotFound orgSlug={orgSlug} />;
  }

  if (feedback === undefined) {
    return <FeedbackDetailSkeleton />;
  }

  const githubIssue =
    feedback.githubHtmlUrl && feedback.githubIssueNumber !== undefined
      ? { number: feedback.githubIssueNumber, url: feedback.githubHtmlUrl }
      : null;

  return (
    <div className="flex h-full flex-col">
      <FeedbackHeader
        createdAt={feedback.createdAt}
        githubIssue={githubIssue}
        isCreatingGithubIssue={isCreatingGithubIssue}
        isPinned={feedback.isPinned}
        onCreateGithubIssue={onCreateGithubIssue}
        orgSlug={orgSlug}
        title={feedback.title}
      />
      <div className="flex-1 overflow-auto">
        <FeedbackMetadataBar feedback={feedback} isAdmin={isAdmin} />
        <div className="mx-auto flex max-w-3xl flex-col">
          <FeedbackDetailSections
            feedback={feedback}
            feedbackId={feedbackId}
            isAdmin={isAdmin}
          />
        </div>
      </div>
    </div>
  );
}

function FeedbackNotFound({ orgSlug }: { orgSlug: string }) {
  return (
    <Empty className="min-h-[50vh]">
      <EmptyHeader>
        <EmptyTitle aria-level={1} role="heading">
          Feedback not found
        </EmptyTitle>
        <EmptyDescription>
          It may have been deleted, or you don’t have access to it.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <ButtonLink
          render={<Link href={`/dashboard/${orgSlug}`} />}
          variant="surface"
        >
          Back to feedback
        </ButtonLink>
      </EmptyContent>
    </Empty>
  );
}

function FeedbackDetailSkeleton() {
  return (
    <div aria-busy="true" className="flex h-full flex-col">
      <span className="sr-only">Loading feedback…</span>
      <div className="flex items-start gap-4 border-b p-6">
        <Skeleton className="h-16 w-12" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-7 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      </div>
      <div className="mx-auto w-full max-w-3xl space-y-4 p-6">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-20 w-full" />
      </div>
    </div>
  );
}
