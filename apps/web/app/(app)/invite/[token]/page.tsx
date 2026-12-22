import type { Metadata } from "next";
import { InvitationPage } from "@/features/organizations/components/invitation/invitation-page";

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: "Your invitation",
};

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <InvitationPage token={token} />;
}
