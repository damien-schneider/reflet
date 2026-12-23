import type { Metadata } from "next";
import { statusMetadata } from "@/features/portal/status/status-metadata";
import { StatusRoute } from "@/features/portal/status/status-route";

interface PageProps {
  params: Promise<{ orgSlug: string }>;
}

export const generateMetadata = async ({
  params,
}: PageProps): Promise<Metadata> =>
  await statusMetadata({ slug: (await params).orgSlug });

export default async function PortalStatusPage({ params }: PageProps) {
  const { orgSlug } = await params;
  return <StatusRoute source={{ slug: orgSlug }} />;
}
