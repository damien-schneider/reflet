import type { Metadata } from "next";
import { milestonesMetadata } from "@/features/portal/roadmap/roadmap-metadata";
import { MilestonesRoute } from "@/features/portal/roadmap/roadmap-route";

interface PageProps {
  params: Promise<{ orgSlug: string }>;
}

export const generateMetadata = async ({
  params,
}: PageProps): Promise<Metadata> =>
  await milestonesMetadata({ slug: (await params).orgSlug });

export default async function PortalMilestonesPage({ params }: PageProps) {
  const { orgSlug } = await params;
  return <MilestonesRoute source={{ slug: orgSlug }} />;
}
