import type { Metadata } from "next";
import { shippedMetadata } from "@/features/portal/shipped/shipped-metadata";
import { ShippedRoute } from "@/features/portal/shipped/shipped-route";

interface PageProps {
  params: Promise<{ feedbackId: string; orgSlug: string }>;
}

export const generateMetadata = async ({
  params,
}: PageProps): Promise<Metadata> => {
  const { feedbackId, orgSlug } = await params;
  return await shippedMetadata({ slug: orgSlug }, feedbackId);
};

export default async function PortalShippedPage({ params }: PageProps) {
  const { feedbackId, orgSlug } = await params;
  return <ShippedRoute id={feedbackId} source={{ slug: orgSlug }} />;
}
