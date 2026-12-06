import { api } from "@reflet/backend/convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import type { Metadata } from "next";

import { fetchPublicOrgName } from "@/features/public-org/lib/public-org-name";
import { BASE_URL, generatePageMetadata } from "@/lib/seo-config";

import ShippedCardClient from "./shipped-card-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ orgSlug: string; feedbackId: string }>;
}): Promise<Metadata> {
  const { orgSlug, feedbackId } = await params;

  try {
    const meta = await fetchQuery(api.feedback.queries.getShippedMeta, {
      id: feedbackId,
    });

    if (meta?.orgSlug === orgSlug) {
      const description = meta.releaseTitle
        ? `"${meta.title}" has been shipped in ${meta.releaseTitle}. See what ${meta.orgName} built based on your feedback.`
        : `"${meta.title}" has been shipped by ${meta.orgName}. You asked, we shipped.`;

      const ogUrl = new URL("/api/og/shipped", BASE_URL);
      ogUrl.searchParams.set("feedback", meta.title);
      if (meta.releaseTitle) {
        ogUrl.searchParams.set("release", meta.releaseTitle);
      }
      if (meta.orgName) {
        ogUrl.searchParams.set("org", meta.orgName);
      }

      return generatePageMetadata({
        description,
        keywords: [meta.orgName, "shipped", "feature request", "changelog"],
        ogImage: ogUrl.toString(),
        path: `/${orgSlug}/shipped/${feedbackId}`,
        title: `Shipped: ${meta.title} – ${meta.orgName}`,
      });
    }
  } catch {
    // Fall through to default metadata
  }

  const orgName = await fetchPublicOrgName(orgSlug);
  return generatePageMetadata({
    description: "See what was shipped based on your feedback.",
    keywords: ["shipped", "feedback", orgName],
    path: `/${orgSlug}/shipped/${feedbackId}`,
    title: `Shipped – ${orgName}`,
  });
}

export default function ShippedPage({
  params,
}: {
  params: Promise<{ orgSlug: string; feedbackId: string }>;
}) {
  return <ShippedCardClient params={params} />;
}
