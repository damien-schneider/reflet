import type { Metadata } from "next";
import { fetchPublicOrgName } from "@/features/public-org/lib/public-org-name";
import { generatePageMetadata } from "@/lib/seo-config";
import PublicChangelogPageClient from "./page-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}): Promise<Metadata> {
  const { orgSlug } = await params;
  const orgName = await fetchPublicOrgName(orgSlug);

  return generatePageMetadata({
    description: `Stay up to date with the latest updates and improvements from ${orgName}. See what's new and what's been shipped.`,
    keywords: [
      "changelog",
      "updates",
      "release notes",
      "product updates",
      "new features",
      orgName,
    ],
    path: `/${orgSlug}/changelog`,
    title: `Changelog – ${orgName}`,
  });
}

export default function PublicChangelogPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  return <PublicChangelogPageClient params={params} />;
}
