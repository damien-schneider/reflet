import { Button, Heading, Hr, Link, Section, Text } from "react-email";
import { BaseLayout } from "./base-layout";
import { baseStyles } from "./styles";

interface VerificationEmailProps {
  userName?: string;
  verificationUrl?: string;
}

export function VerificationEmail({
  userName,
  verificationUrl = "https://example.com/verify",
}: VerificationEmailProps) {
  const greeting = userName ? `Hi ${userName}` : "Hi";

  return (
    <BaseLayout preview="Verify your email address for Reflet">
      <Heading style={baseStyles.heading}>{greeting},</Heading>
      <Text style={baseStyles.paragraph}>
        Confirm that this email address belongs to you to finish setting up your
        Reflet account.
      </Text>
      <Section style={baseStyles.buttonWrapper}>
        <Button href={verificationUrl} style={baseStyles.button}>
          Verify email
        </Button>
      </Section>
      <Text style={baseStyles.linkText}>
        If the button doesn’t work, copy and paste this link into your browser:
      </Text>
      <Link href={verificationUrl} style={baseStyles.link}>
        {verificationUrl}
      </Link>
      <Hr style={baseStyles.hr} />
      <Text style={baseStyles.disclaimer}>
        If you didn’t ask to use this address on Reflet, you can ignore this
        email.
      </Text>
    </BaseLayout>
  );
}

export default VerificationEmail;
