import type { Metadata } from "next";
import { releaseMetadata } from "@/features/portal/changelog/changelog-metadata";
import { ReleaseRoute } from "@/features/portal/changelog/changelog-route";

interface PageProps {
  params: Promise<{ orgSlug: string; release: string }>;
}

export const generateMetadata = async ({
  params,
}: PageProps): Promise<Metadata> => {
  const { orgSlug, release } = await params;
  return await releaseMetadata({ slug: orgSlug }, decodeURIComponent(release));
};

export default async function PortalReleasePage({ params }: PageProps) {
  const { orgSlug, release } = await params;
  return (
    <ReleaseRoute
      name={decodeURIComponent(release)}
      source={{ slug: orgSlug }}
    />
  );
}
