import { Button, Heading, Hr, Link, Section, Text } from "react-email";
import { BaseLayout } from "./base-layout";
import { baseStyles } from "./styles";

interface SubscriptionConfirmationEmailProps {
  confirmUrl?: string;
  list?: "changelog" | "status";
  organizationName?: string;
}

const LIST_LABELS = {
  changelog: "changelog",
  status: "status updates",
} as const;

export function SubscriptionConfirmationEmail({
  organizationName = "Acme",
  list = "changelog",
  confirmUrl = "https://example.com/subscriptions/confirm",
}: SubscriptionConfirmationEmailProps) {
  const listLabel = LIST_LABELS[list];

  return (
    <BaseLayout
      preview={`Confirm your subscription to ${organizationName} ${listLabel}`}
    >
      <Heading style={baseStyles.heading}>Confirm your subscription</Heading>
      <Text style={baseStyles.paragraph}>
        Someone asked to subscribe this address to{" "}
        <strong>{organizationName}</strong> {listLabel}. You won’t get any
        emails until you confirm.
      </Text>
      <Section style={baseStyles.buttonWrapper}>
        <Button href={confirmUrl} style={baseStyles.button}>
          Confirm subscription
        </Button>
      </Section>
      <Text style={baseStyles.linkText}>
        If the button doesn’t work, copy and paste this link into your browser:
      </Text>
      <Link href={confirmUrl} style={baseStyles.link}>
        {confirmUrl}
      </Link>
      <Hr style={baseStyles.hr} />
      <Text style={baseStyles.disclaimer}>
        If you didn’t ask for this, you can ignore this email.
      </Text>
    </BaseLayout>
  );
}

export default SubscriptionConfirmationEmail;
