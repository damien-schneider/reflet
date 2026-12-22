import { BaseLayout } from "../../layout/base-layout";
import {
  EmailAction,
  EmailFallbackLink,
  EmailHeading,
  EmailNote,
  EmailText,
} from "../../layout/content";

interface PasswordResetEmailProps {
  resetUrl?: string;
  userName?: string;
}

export function PasswordResetEmail({
  userName,
  resetUrl = "https://example.com/reset",
}: PasswordResetEmailProps) {
  return (
    <BaseLayout preview="Reset your Reflet password">
      <EmailHeading>Reset your password</EmailHeading>
      <EmailText>{userName ? `Hi ${userName},` : "Hi,"}</EmailText>
      <EmailText>
        We received a request to reset your password. Choose a new one with the
        button below. The link works for 1 hour.
      </EmailText>
      <EmailAction href={resetUrl}>Reset password</EmailAction>
      <EmailFallbackLink href={resetUrl} />
      <EmailNote>
        If you didn’t ask to reset your password, you can ignore this email.
        Your password stays the same.
      </EmailNote>
    </BaseLayout>
  );
}

export default PasswordResetEmail;
