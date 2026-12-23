import {
  EmailAction,
  EmailFallbackLink,
  EmailHeading,
  EmailNote,
  EmailStrong,
  EmailText,
} from "../../layout/content";
import type { CustomerBrandProps } from "../../layout/customer-layout";
import { CustomerLayout } from "../../layout/customer-layout";

interface SupportContactConfirmationEmailProps extends CustomerBrandProps {
  confirmUrl?: string;
}

export function SupportContactConfirmationEmail({
  confirmUrl = "https://www.reflet.app/acme/support/confirm?token=token",
  hideBranding,
  organizationLogo,
  organizationName = "Acme",
}: SupportContactConfirmationEmailProps) {
  return (
    <CustomerLayout
      hideBranding={hideBranding}
      organizationLogo={organizationLogo}
      organizationName={organizationName}
      preview={`Confirm your email to get replies from ${organizationName}`}
    >
      <EmailHeading>Confirm your email</EmailHeading>
      <EmailText>
        We received your message to{" "}
        <EmailStrong>{organizationName}</EmailStrong>. Confirm this address to
        get an email when they reply.
      </EmailText>
      <EmailAction href={confirmUrl}>Confirm my email</EmailAction>
      <EmailFallbackLink href={confirmUrl} />
      <EmailNote>
        If you did not contact {organizationName}, ignore this email.
      </EmailNote>
    </CustomerLayout>
  );
}

export default SupportContactConfirmationEmail;
