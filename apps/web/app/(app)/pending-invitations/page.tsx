import { api } from "@reflet/backend/convex/_generated/api";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PendingInvitations } from "@/features/organizations/components/invitation/pending-invitations";
import { fetchAuthQuery } from "@/lib/auth-server";

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: "Your invitations",
};

export default async function PendingInvitationsPage() {
  const invitations = await fetchAuthQuery(
    api.organizations.invitations.listMyPendingInvitations
  );

  if (invitations.length === 0) {
    redirect("/dashboard");
  }

  return <PendingInvitations />;
}
