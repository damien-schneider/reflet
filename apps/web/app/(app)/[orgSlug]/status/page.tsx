import { api } from "@reflet/backend/convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import type { Metadata } from "next";
import { generatePageMetadata } from "@/lib/seo-config";
import PublicStatusPageClient from "./page-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}): Promise<Metadata> {
  const { orgSlug } = await params;
  const meta = await fetchQuery(api.status.publicQueries.getPublicStatusMeta, {
    orgSlug,
  }).catch(() => null);
  const orgName = meta?.orgName ?? orgSlug;

  return generatePageMetadata({
    description: `Live status, uptime and incidents for ${orgName} services. Subscribe to get notified about outages.`,
    keywords: [
      "status",
      "uptime",
      "incidents",
      "system status",
      "service health",
      orgName,
    ],
    path: `/${orgSlug}/status`,
    title: `${orgName} status`,
  });
}

export default function PublicStatusPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  return <PublicStatusPageClient params={params} />;
}
