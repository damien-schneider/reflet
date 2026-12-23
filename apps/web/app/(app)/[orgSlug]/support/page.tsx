import type { Metadata } from "next";
import { supportMetadata } from "@/features/portal/support/support-metadata";
import { SupportRoute } from "@/features/portal/support/support-route";

interface PageProps {
  params: Promise<{ orgSlug: string }>;
}

export const generateMetadata = async ({
  params,
}: PageProps): Promise<Metadata> =>
  await supportMetadata({ slug: (await params).orgSlug });

export default async function PortalSupportPage({ params }: PageProps) {
  const { orgSlug } = await params;
  return <SupportRoute source={{ slug: orgSlug }} />;
}
