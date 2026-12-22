import { BaseLayout } from "../../layout/base-layout";
import {
  EmailAction,
  EmailHeading,
  EmailQuote,
  EmailStrong,
  EmailText,
} from "../../layout/content";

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
    <BaseLayout
      preview={title}
      reason={`You get this email because you follow new feedback at ${organizationName}.`}
    >
      <EmailHeading>{title}</EmailHeading>
      <EmailText>
        Organization: <EmailStrong>{organizationName}</EmailStrong>
      </EmailText>
      {authorEmail ? <EmailText>From: {authorEmail}</EmailText> : null}
      {excerpt ? <EmailQuote>“{excerpt}”</EmailQuote> : null}
      {awaitingApproval ? (
        <EmailText>
          This feedback is waiting for your approval before it’s published.
        </EmailText>
      ) : null}
      <EmailAction href={feedbackUrl}>Open in dashboard</EmailAction>
    </BaseLayout>
  );
}

export default NewFeedbackAlertEmail;
