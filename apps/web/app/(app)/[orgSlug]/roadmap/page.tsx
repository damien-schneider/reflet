import type { Metadata } from "next";
import { fetchPublicOrgName } from "@/features/public-org/lib/public-org-name";
import { generatePageMetadata } from "@/lib/seo-config";
import PublicRoadmapPageClient from "./page-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}): Promise<Metadata> {
  const { orgSlug } = await params;
  const orgName = await fetchPublicOrgName(orgSlug);

  return generatePageMetadata({
    description: `See what ${orgName} is working on and what’s coming next. Transparent product roadmap with planned features and development progress.`,
    keywords: [
      "roadmap",
      "product roadmap",
      "development progress",
      "planned features",
      orgName,
    ],
    path: `/${orgSlug}/roadmap`,
    title: `Roadmap – ${orgName}`,
  });
}

export default function PublicRoadmapPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  return <PublicRoadmapPageClient params={params} />;
}
