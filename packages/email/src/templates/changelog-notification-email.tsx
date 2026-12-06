import { Button, Heading, Link, Section, Text } from "react-email";
import { BaseLayout } from "./base-layout";
import { baseStyles } from "./styles";

interface ChangelogNotificationEmailProps {
  organizationName?: string;
  releaseDescription?: string;
  releaseTitle?: string;
  releaseUrl?: string;
  releaseVersion?: string;
  unsubscribeUrl?: string;
}

const MAX_DESCRIPTION_LENGTH = 300;

function truncateDescription(description: string): string {
  if (description.length <= MAX_DESCRIPTION_LENGTH) {
    return description;
  }
  return `${description.slice(0, MAX_DESCRIPTION_LENGTH).trim()}...`;
}

export function ChangelogNotificationEmail({
  organizationName = "Acme",
  releaseTitle = "New release",
  // No default: an unversioned release must not show a made-up "(v1.0.0)".
  releaseVersion,
  releaseDescription = "What changed in this release...",
  releaseUrl = "https://example.com/changelog",
  unsubscribeUrl = "https://example.com/unsubscribe",
}: ChangelogNotificationEmailProps) {
  const truncatedDescription = truncateDescription(releaseDescription);

  return (
    <BaseLayout
      preview={`${organizationName} published an update: ${releaseTitle}`}
    >
      <Heading style={baseStyles.heading}>
        {releaseTitle}
        {releaseVersion ? ` (${releaseVersion})` : ""}
      </Heading>
      <Text style={baseStyles.paragraph}>
        <strong>{organizationName}</strong> just published an update.
      </Text>
      <Text style={baseStyles.paragraph}>{truncatedDescription}</Text>
      <Section style={baseStyles.buttonWrapper}>
        <Button href={releaseUrl} style={baseStyles.button}>
          Read the update
        </Button>
      </Section>
      <Section style={{ marginTop: "32px", textAlign: "center" as const }}>
        <Text style={baseStyles.disclaimer}>
          You’re receiving this email because you subscribed to the{" "}
          {organizationName} changelog.
        </Text>
        <Text style={baseStyles.disclaimer}>
          <Link href={unsubscribeUrl} style={baseStyles.footerLink}>
            Unsubscribe
          </Link>
        </Text>
        <Text style={baseStyles.disclaimer}>Reflet · Paris, France</Text>
      </Section>
    </BaseLayout>
  );
}

export default ChangelogNotificationEmail;
