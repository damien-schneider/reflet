import type { Metadata } from "next";
import { roadmapMetadata } from "@/features/portal/roadmap/roadmap-metadata";
import { RoadmapRoute } from "@/features/portal/roadmap/roadmap-route";

interface PageProps {
  params: Promise<{ orgSlug: string }>;
}

export const generateMetadata = async ({
  params,
}: PageProps): Promise<Metadata> =>
  await roadmapMetadata({ slug: (await params).orgSlug });

export default async function PortalRoadmapPage({ params }: PageProps) {
  const { orgSlug } = await params;
  return <RoadmapRoute source={{ slug: orgSlug }} />;
}
