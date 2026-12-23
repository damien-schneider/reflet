import { EmailAction, EmailHeading, EmailText } from "../../layout/content";
import type { CustomerBrandProps } from "../../layout/customer-layout";
import { CustomerLayout } from "../../layout/customer-layout";

interface ChangelogNotificationEmailProps extends CustomerBrandProps {
  releaseDescription?: string;
  releaseTitle?: string;
  releaseUrl?: string;
  releaseVersion?: string;
  unsubscribeUrl?: string;
}

export function ChangelogNotificationEmail({
  hideBranding,
  organizationLogo,
  organizationName = "Acme",
  releaseTitle = "New release",
  // No default: an unversioned release must not show a made-up "(v1.0.0)".
  releaseVersion,
  releaseDescription,
  releaseUrl = "https://example.com/changelog",
  unsubscribeUrl = "https://example.com/unsubscribe",
}: ChangelogNotificationEmailProps) {
  return (
    <CustomerLayout
      hideBranding={hideBranding}
      organizationLogo={organizationLogo}
      organizationName={organizationName}
      preview={`${organizationName} published an update: ${releaseTitle}`}
      reason={`You get this email because you subscribed to the ${organizationName} changelog.`}
      unsubscribeUrl={unsubscribeUrl}
    >
      <EmailHeading>
        {releaseTitle}
        {releaseVersion ? ` (${releaseVersion})` : ""}
      </EmailHeading>
      {releaseDescription ? <EmailText>{releaseDescription}</EmailText> : null}
      <EmailAction href={releaseUrl}>Read the release</EmailAction>
    </CustomerLayout>
  );
}

export default ChangelogNotificationEmail;
