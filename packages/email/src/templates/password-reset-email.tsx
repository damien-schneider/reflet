import { Button, Heading, Hr, Link, Section, Text } from "react-email";
import { BaseLayout } from "./base-layout";
import { baseStyles } from "./styles";

interface PasswordResetEmailProps {
  resetUrl?: string;
  userName?: string;
}

export function PasswordResetEmail({
  userName,
  resetUrl = "https://example.com/reset",
}: PasswordResetEmailProps) {
  const greeting = userName ? `Hi ${userName}` : "Hi";

  return (
    <BaseLayout preview="Reset your Reflet password">
      <Heading style={baseStyles.heading}>{greeting},</Heading>
      <Text style={baseStyles.paragraph}>
        We received a request to reset your password. Choose a new one with the
        button below.
      </Text>
      <Section style={baseStyles.buttonWrapper}>
        <Button href={resetUrl} style={baseStyles.button}>
          Reset password
        </Button>
      </Section>
      <Text style={baseStyles.linkText}>
        If the button doesn’t work, copy and paste this link into your browser:
      </Text>
      <Link href={resetUrl} style={baseStyles.link}>
        {resetUrl}
      </Link>
      <Hr style={baseStyles.hr} />
      <Text style={baseStyles.disclaimer}>
        If you didn’t ask to reset your password, you can ignore this email.
        Your password stays the same.
      </Text>
      <Text style={{ ...baseStyles.disclaimer, marginTop: "8px" }}>
        For your security, this link expires in 1 hour.
      </Text>
    </BaseLayout>
  );
}

export default PasswordResetEmail;
