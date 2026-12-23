import { BaseLayout } from "../../layout/base-layout";
import {
  EmailAction,
  EmailFallbackLink,
  EmailHeading,
  EmailNote,
  EmailStrong,
  EmailText,
} from "../../layout/content";

interface InvitationEmailProps {
  acceptUrl?: string;
  inviterName?: string;
  organizationName?: string;
  role?: "admin" | "member";
}

export function InvitationEmail({
  organizationName = "Acme",
  inviterName = "Jane Doe",
  role = "member",
  acceptUrl = "https://example.com/accept",
}: InvitationEmailProps) {
  const roleLabel = role === "admin" ? "an admin" : "a member";

  return (
    <BaseLayout
      preview={`You’re invited to join ${organizationName} on Reflet`}
    >
      <EmailHeading>Join {organizationName} on Reflet</EmailHeading>
      <EmailText>
        {inviterName} invited you to join{" "}
        <EmailStrong>{organizationName}</EmailStrong> as {roleLabel}.
      </EmailText>
      <EmailText>
        Once you accept, you can work on the requests, the roadmap and the
        changelog of this workspace.
      </EmailText>
      <EmailAction href={acceptUrl}>Accept invitation</EmailAction>
      <EmailFallbackLink href={acceptUrl} />
      <EmailNote>This invitation expires in 7 days.</EmailNote>
    </BaseLayout>
  );
}

export default InvitationEmail;
