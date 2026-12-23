import {
  EmailAction,
  EmailFallbackLink,
  EmailHeading,
  EmailNote,
  EmailText,
} from "../../layout/content";
import type { CustomerBrandProps } from "../../layout/customer-layout";
import { CustomerLayout } from "../../layout/customer-layout";

interface SupportReplyNoticeEmailProps extends CustomerBrandProps {
  threadUrl?: string;
}

export function SupportReplyNoticeEmail({
  hideBranding,
  organizationLogo,
  organizationName = "Acme",
  threadUrl = "https://www.reflet.app/acme/support/t/token",
}: SupportReplyNoticeEmailProps) {
  return (
    <CustomerLayout
      hideBranding={hideBranding}
      organizationLogo={organizationLogo}
      organizationName={organizationName}
      preview={`${organizationName} replied to you`}
      showReplyMarker
    >
      <EmailHeading>{organizationName} replied to you</EmailHeading>
      <EmailText>
        You have a new reply to your support request. Open the conversation to
        read it, or reply to this email.
      </EmailText>
      <EmailAction href={threadUrl}>View the conversation</EmailAction>
      <EmailFallbackLink href={threadUrl} />
      <EmailNote>
        You can turn off these emails from the conversation page.
      </EmailNote>
    </CustomerLayout>
  );
}

export default SupportReplyNoticeEmail;
