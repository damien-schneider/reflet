import { Button, Heading, Section, Text } from "react-email";
import { BaseLayout } from "./base-layout";
import { baseStyles } from "./styles";

interface SupportInboxAlertEmailProps {
  conversationUrl?: string;
  organizationName?: string;
  personLabel?: string;
  preview?: string;
}

export function SupportInboxAlertEmail({
  conversationUrl = "https://www.reflet.app/dashboard",
  organizationName = "Acme",
  personLabel = "customer@example.com",
  preview = "Hi, I have a question about my invoice.",
}: SupportInboxAlertEmailProps) {
  return (
    <BaseLayout preview={`New message from ${personLabel}`}>
      <Heading style={baseStyles.heading}>
        New message from {personLabel}
      </Heading>
      <Text style={baseStyles.paragraph}>
        A customer wrote to <strong>{organizationName}</strong> support:
      </Text>
      <Text style={baseStyles.paragraph}>“{preview}”</Text>
      <Section style={baseStyles.buttonWrapper}>
        <Button href={conversationUrl} style={baseStyles.button}>
          Open conversation
        </Button>
      </Section>
      <Text style={baseStyles.linkText}>
        You won’t get another email for this conversation until this message is
        read.
      </Text>
    </BaseLayout>
  );
}

export default SupportInboxAlertEmail;
