import type { Metadata } from "next";
import { changelogMetadata } from "@/features/portal/changelog/changelog-metadata";
import { ChangelogRoute } from "@/features/portal/changelog/changelog-route";

interface PageProps {
  params: Promise<{ orgSlug: string }>;
}

export const generateMetadata = async ({
  params,
}: PageProps): Promise<Metadata> =>
  await changelogMetadata({ slug: (await params).orgSlug });

export default async function PortalChangelogPage({ params }: PageProps) {
  const { orgSlug } = await params;
  return <ChangelogRoute source={{ slug: orgSlug }} />;
}
