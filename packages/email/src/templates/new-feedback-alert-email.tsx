import { Button, Heading, Section, Text } from "react-email";
import { BaseLayout } from "./base-layout";
import { baseStyles } from "./styles";

interface NewFeedbackAlertEmailProps {
  authorEmail?: string;
  awaitingApproval?: boolean;
  excerpt?: string;
  feedbackTitle?: string;
  feedbackUrl?: string;
  organizationName?: string;
}

export function NewFeedbackAlertEmail({
  authorEmail,
  awaitingApproval = false,
  excerpt = "Exporting a 4K recording freezes at 99%.",
  feedbackTitle = "Export freezes",
  feedbackUrl = "https://www.reflet.app/dashboard",
  organizationName = "Acme",
}: NewFeedbackAlertEmailProps) {
  const title = `New feedback: ${feedbackTitle}`;
  return (
    <BaseLayout preview={title}>
      <Heading style={baseStyles.heading}>{title}</Heading>
      <Text style={baseStyles.paragraph}>
        Organization: <strong>{organizationName}</strong>
      </Text>
      {authorEmail ? (
        <Text style={baseStyles.paragraph}>From: {authorEmail}</Text>
      ) : null}
      {excerpt ? <Text style={baseStyles.paragraph}>“{excerpt}”</Text> : null}
      {awaitingApproval ? (
        <Text style={baseStyles.paragraph}>
          This feedback is waiting for your approval before it’s published.
        </Text>
      ) : null}
      <Section style={baseStyles.buttonWrapper}>
        <Button href={feedbackUrl} style={baseStyles.button}>
          Open in dashboard
        </Button>
      </Section>
    </BaseLayout>
  );
}

export default NewFeedbackAlertEmail;
