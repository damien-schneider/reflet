import type { Metadata } from "next";
import { contactMetadata } from "@/features/portal/support/support-metadata";
import { ContactRoute } from "@/features/portal/support/support-route";

interface PageProps {
  params: Promise<{ orgSlug: string }>;
}

export const generateMetadata = async ({
  params,
}: PageProps): Promise<Metadata> =>
  await contactMetadata({ slug: (await params).orgSlug });

export default async function PortalContactPage({ params }: PageProps) {
  const { orgSlug } = await params;
  return <ContactRoute source={{ slug: orgSlug }} />;
}
