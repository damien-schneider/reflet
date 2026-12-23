import type { Metadata } from "next";
import { PortalAccountPage } from "@/features/portal/account/portal-account-page";
import { portalMetadata } from "@/features/portal/server/portal-metadata";
import { readPortal } from "@/features/portal/server/read-portal";

interface PageProps {
  params: Promise<{ orgSlug: string }>;
}

export const generateMetadata = async ({
  params,
}: PageProps): Promise<Metadata> =>
  await portalMetadata(
    { slug: (await params).orgSlug },
    {
      description: () => "Your name, your email and what you hear about.",
      noIndex: true,
      path: "/account",
      title: (name) => `Your account – ${name}`,
    }
  );

export default async function PortalAccountRoute({ params }: PageProps) {
  const { orgSlug } = await params;
  return <PortalAccountPage request={await readPortal({ slug: orgSlug })} />;
}
