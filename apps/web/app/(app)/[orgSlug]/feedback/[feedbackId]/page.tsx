import { api } from "@reflet/backend/convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import type { Metadata } from "next";

import { fetchPublicOrgName } from "@/features/public-org/lib/public-org-name";
import { toId } from "@/lib/convex-helpers";
import { generatePageMetadata } from "@/lib/seo-config";

import FeedbackItemClient from "./feedback-item-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ orgSlug: string; feedbackId: string }>;
}): Promise<Metadata> {
  const { orgSlug, feedbackId } = await params;

  try {
    const meta = await fetchQuery(api.feedback.queries.getPublicMeta, {
      id: toId("feedback", feedbackId),
    });

    if (meta?.orgSlug === orgSlug) {
      const description = meta.description
        ? meta.description.slice(0, 160)
        : `Feature request for ${meta.orgName}. ${meta.voteCount} votes.`;

      return generatePageMetadata({
        description,
        keywords: [meta.orgName, "feedback", "feature request", meta.status],
        path: `/${orgSlug}/feedback/${feedbackId}`,
        title: `${meta.title} – ${meta.orgName}`,
      });
    }
  } catch {
    // Fall through to default metadata
  }

  const orgName = await fetchPublicOrgName(orgSlug);
  return generatePageMetadata({
    description: `View feedback and feature requests for ${orgName}.`,
    keywords: ["feedback", "feature request", orgName],
    path: `/${orgSlug}/feedback/${feedbackId}`,
    title: `Feedback – ${orgName}`,
  });
}

export default function FeedbackItemPage({
  params,
}: {
  params: Promise<{ orgSlug: string; feedbackId: string }>;
}) {
  return <FeedbackItemClient params={params} />;
}
