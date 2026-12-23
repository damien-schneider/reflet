import { BaseLayout } from "../../layout/base-layout";
import { EmailHeading, EmailNote, EmailText } from "../../layout/content";

interface SupportForwardingTestEmailProps {
  organizationName?: string;
}

export function SupportForwardingTestEmail({
  organizationName = "Acme",
}: SupportForwardingTestEmailProps) {
  return (
    <BaseLayout preview="Reflet forwarding test">
      <EmailHeading>Forwarding test</EmailHeading>
      <EmailText>
        Reflet sent this email to check that the support address of{" "}
        {organizationName} forwards messages to your Reflet inbox. If forwarding
        works, the settings page will show it as verified within a minute.
      </EmailText>
      <EmailNote>No action is needed. You can delete this email.</EmailNote>
    </BaseLayout>
  );
}

export default SupportForwardingTestEmail;
