"use client";

import { PageBody, PageLayout } from "@ctrl-ui/react/ui/page-layout";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import type { ReactNode } from "react";
import {
  DetailSkeleton,
  FeedbackNotFound,
  PublicFeedbackDetailContent,
} from "@/features/feedback/components/public-feedback-detail/public-feedback-detail-content";

interface PublicFeedbackOrg {
  _id: Id<"organizations">;
}

export function PublicFeedbackDetailPage({
  feedbackId,
  notFound,
  org,
}: {
  /** Raw id from the URL; it may be malformed. */
  feedbackId: string;
  notFound: ReactNode;
  org: PublicFeedbackOrg | null | undefined;
}) {
  if (org === null) {
    return notFound;
  }

  return (
    <PageLayout scroll="page" width="content">
      <PageBody>
        {org === undefined ? (
          <DetailSkeleton />
        ) : (
          <OrgFeedbackDetail feedbackId={feedbackId} org={org} />
        )}
      </PageBody>
    </PageLayout>
  );
}

function OrgFeedbackDetail({
  feedbackId,
  org,
}: {
  feedbackId: string;
  org: PublicFeedbackOrg;
}) {
  const resolvedId = useQuery(api.feedback.queries.resolveId, {
    id: feedbackId,
  });
  const membership = useQuery(api.organizations.members.getMembership, {
    organizationId: org._id,
  });

  if (resolvedId === undefined) {
    return <DetailSkeleton />;
  }
  if (resolvedId === null) {
    return <FeedbackNotFound />;
  }

  return (
    <PublicFeedbackDetailContent
      feedbackId={resolvedId}
      isAdmin={membership?.role === "admin" || membership?.role === "owner"}
      organizationId={org._id}
    />
  );
}
