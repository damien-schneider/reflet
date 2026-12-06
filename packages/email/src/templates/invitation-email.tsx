import { Button, Heading, Hr, Link, Section, Text } from "react-email";
import { BaseLayout } from "./base-layout";
import { baseStyles } from "./styles";

interface InvitationEmailProps {
  acceptUrl?: string;
  inviterName?: string;
  organizationName?: string;
  role?: "admin" | "member";
}

export function InvitationEmail({
  organizationName = "Acme",
  inviterName = "Jane Doe",
  role = "member",
  acceptUrl = "https://example.com/accept",
}: InvitationEmailProps) {
  const roleLabel = role === "admin" ? "an admin" : "a member";

  return (
    <BaseLayout
      preview={`You’re invited to join ${organizationName} on Reflet`}
    >
      <Heading style={baseStyles.heading}>
        Join {organizationName} on Reflet
      </Heading>
      <Text style={baseStyles.paragraph}>
        {inviterName} invited you to join <strong>{organizationName}</strong> as{" "}
        {roleLabel}.
      </Text>
      <Text style={baseStyles.paragraph}>
        Once you accept, you can work on the organization’s feedback boards,
        roadmap, and changelog.
      </Text>
      <Section style={baseStyles.buttonWrapper}>
        <Button href={acceptUrl} style={baseStyles.button}>
          Accept invitation
        </Button>
      </Section>
      <Hr style={baseStyles.hr} />
      <Text style={baseStyles.linkText}>
        If the button doesn’t work, copy and paste this link into your browser:
      </Text>
      <Link href={acceptUrl} style={baseStyles.link}>
        {acceptUrl}
      </Link>
      <Text style={baseStyles.expiryText}>
        This invitation expires in 7 days.
      </Text>
    </BaseLayout>
  );
}

export default InvitationEmail;
