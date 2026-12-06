import { Button, Heading, Link, Section, Text } from "react-email";
import { BaseLayout } from "./base-layout";
import { baseStyles } from "./styles";

interface FeedbackShippedEmailProps {
  feedbackTitle?: string;
  feedbackUrl?: string;
  organizationName?: string;
  releaseTitle?: string;
  releaseUrl?: string;
  unsubscribeUrl?: string;
}

export function FeedbackShippedEmail({
  organizationName = "Acme",
  feedbackTitle = "Dark mode",
  releaseTitle = "Version 2.0",
  feedbackUrl = "https://example.com/feedback",
  releaseUrl = "https://example.com/release",
  unsubscribeUrl = "https://example.com/unsubscribe",
}: FeedbackShippedEmailProps) {
  return (
    <BaseLayout
      preview={`${organizationName} shipped your feedback: ${feedbackTitle}`}
    >
      <Heading style={baseStyles.heading}>Your feedback shipped</Heading>
      <Text style={baseStyles.paragraph}>
        Good news: <strong>{organizationName}</strong> shipped something you
        asked for.
      </Text>

      <Section style={{ marginBottom: "24px" }}>
        <Text style={{ ...baseStyles.paragraph, fontWeight: "bold" }}>
          Your feedback
        </Text>
        <Text style={baseStyles.paragraph}>{feedbackTitle}</Text>
      </Section>

      <Section style={{ marginBottom: "24px" }}>
        <Text style={{ ...baseStyles.paragraph, fontWeight: "bold" }}>
          Included in
        </Text>
        <Text style={baseStyles.paragraph}>{releaseTitle}</Text>
      </Section>

      <Section style={baseStyles.buttonWrapper}>
        <Button href={feedbackUrl} style={baseStyles.button}>
          View feedback
        </Button>
      </Section>

      <Section style={{ marginTop: "12px", ...baseStyles.buttonWrapper }}>
        <Button
          href={releaseUrl}
          style={{ ...baseStyles.button, backgroundColor: "#6b7280" }}
        >
          View release notes
        </Button>
      </Section>

      <Section style={{ marginTop: "32px", textAlign: "center" as const }}>
        <Text style={baseStyles.disclaimer}>
          You’re receiving this because you follow this feedback on{" "}
          {organizationName}.
        </Text>
        <Text style={baseStyles.disclaimer}>
          <Link href={unsubscribeUrl} style={baseStyles.footerLink}>
            Manage email notifications
          </Link>
        </Text>
        <Text style={baseStyles.disclaimer}>Reflet · Paris, France</Text>
      </Section>
    </BaseLayout>
  );
}

export default FeedbackShippedEmail;
