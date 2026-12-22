import { BaseLayout } from "../../layout/base-layout";
import {
  EmailAction,
  EmailHeading,
  EmailNote,
  EmailQuote,
  EmailStrong,
  EmailText,
} from "../../layout/content";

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
      <EmailHeading>New message from {personLabel}</EmailHeading>
      <EmailText>
        A customer wrote to <EmailStrong>{organizationName}</EmailStrong>{" "}
        support:
      </EmailText>
      <EmailQuote>“{preview}”</EmailQuote>
      <EmailAction href={conversationUrl}>Open conversation</EmailAction>
      <EmailNote>
        You won’t get another email for this conversation until this message is
        read.
      </EmailNote>
    </BaseLayout>
  );
}

export default SupportInboxAlertEmail;
