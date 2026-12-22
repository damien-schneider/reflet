import { Button, Heading, Section, Text } from "react-email";
import type { CustomerBrandProps } from "./customer-layout";
import { CustomerLayout } from "./customer-layout";
import { baseStyles } from "./styles";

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
      <Heading style={baseStyles.heading}>
        {releaseTitle}
        {releaseVersion ? ` (${releaseVersion})` : ""}
      </Heading>
      {releaseDescription ? (
        <Text style={baseStyles.paragraph}>{releaseDescription}</Text>
      ) : null}
      <Section style={baseStyles.buttonWrapper}>
        <Button href={releaseUrl} style={baseStyles.button}>
          Read the release
        </Button>
      </Section>
    </CustomerLayout>
  );
}

export default ChangelogNotificationEmail;
