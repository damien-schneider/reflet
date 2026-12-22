import { BaseLayout } from "../../layout/base-layout";
import {
  EmailAction,
  EmailFallbackLink,
  EmailHeading,
  EmailNote,
  EmailText,
} from "../../layout/content";

interface VerificationEmailProps {
  userName?: string;
  verificationUrl?: string;
}

export function VerificationEmail({
  userName,
  verificationUrl = "https://example.com/verify",
}: VerificationEmailProps) {
  return (
    <BaseLayout preview="Verify your email address for Reflet">
      <EmailHeading>Verify your email</EmailHeading>
      <EmailText>{userName ? `Hi ${userName},` : "Hi,"}</EmailText>
      <EmailText>
        Confirm that this email address belongs to you to finish setting up your
        Reflet account.
      </EmailText>
      <EmailAction href={verificationUrl}>Verify email</EmailAction>
      <EmailFallbackLink href={verificationUrl} />
      <EmailNote>
        If you didn’t ask to use this address on Reflet, you can ignore this
        email.
      </EmailNote>
    </BaseLayout>
  );
}

export default VerificationEmail;
