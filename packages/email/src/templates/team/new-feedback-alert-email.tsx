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
  manageUrl?: string;
  organizationName?: string;
}

export function NewFeedbackAlertEmail({
  authorEmail,
  awaitingApproval = false,
  excerpt = "Exporting a 4K recording freezes at 99%.",
  feedbackTitle = "Export freezes",
  feedbackUrl = "https://www.reflet.app/dashboard",
  manageUrl = "https://www.reflet.app/dashboard/account",
  organizationName = "Acme",
}: NewFeedbackAlertEmailProps) {
  const title = `New request: ${feedbackTitle}`;
  return (
    <BaseLayout
      manageUrl={manageUrl}
      preview={title}
      reason={`You get this email because you follow new requests in ${organizationName}.`}
    >
      <EmailHeading>{title}</EmailHeading>
      <EmailText>
        In <EmailStrong>{organizationName}</EmailStrong>
      </EmailText>
      {authorEmail ? <EmailText>From: {authorEmail}</EmailText> : null}
      {excerpt ? <EmailQuote>“{excerpt}”</EmailQuote> : null}
      {awaitingApproval ? (
        <EmailText>
          It waits for your approval before anyone else sees it.
        </EmailText>
      ) : null}
      <EmailAction href={feedbackUrl}>Open in dashboard</EmailAction>
    </BaseLayout>
  );
}

export default NewFeedbackAlertEmail;
