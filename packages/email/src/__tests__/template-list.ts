import type { ReactElement } from "react";
import { InvitationEmail } from "../templates/account/invitation-email";
import { PasswordResetEmail } from "../templates/account/password-reset-email";
import { PlatformAlertEmail } from "../templates/account/platform-alert-email";
import { VerificationEmail } from "../templates/account/verification-email";
import { ChangelogNotificationEmail } from "../templates/customers/changelog-notification-email";
import { FeedbackShippedEmail } from "../templates/customers/feedback-shipped-email";
import { StatusIncidentEmail } from "../templates/customers/status-incident-email";
import { StatusMaintenanceEmail } from "../templates/customers/status-maintenance-email";
import { SubscriptionConfirmationEmail } from "../templates/customers/subscription-confirmation-email";
import { SupportContactConfirmationEmail } from "../templates/support/support-contact-confirmation-email";
import { SupportReplyEmail } from "../templates/support/support-reply-email";
import { SupportReplyNoticeEmail } from "../templates/support/support-reply-notice-email";
import { NewFeedbackAlertEmail } from "../templates/team/new-feedback-alert-email";
import { SupportForwardingTestEmail } from "../templates/team/support-forwarding-test-email";
import { SupportInboxAlertEmail } from "../templates/team/support-inbox-alert-email";
import { WeeklyDigestEmail } from "../templates/team/weekly-digest-email";

export const ACME = {
  organizationLogo: "https://files.example.com/acme.png",
  organizationName: "Acme",
};

interface Template {
  email: ReactElement;
  name: string;
}

const customerTemplates = (brand: typeof ACME, hideBranding: boolean) => {
  const from = { ...brand, hideBranding };
  return [
    { email: ChangelogNotificationEmail(from), name: "changelog" },
    { email: FeedbackShippedEmail(from), name: "shipped request" },
    { email: StatusIncidentEmail(from), name: "incident" },
    { email: StatusMaintenanceEmail(from), name: "maintenance" },
    {
      email: SubscriptionConfirmationEmail(from),
      name: "subscription confirmation",
    },
    { email: SupportReplyEmail(from), name: "support reply" },
    { email: SupportReplyNoticeEmail(from), name: "support reply notice" },
    {
      email: SupportContactConfirmationEmail(from),
      name: "contact confirmation",
    },
  ] satisfies Template[];
};

export const CUSTOMER_TEMPLATES: Template[] = customerTemplates(ACME, false);
export const UNBRANDED_TEMPLATES: Template[] = customerTemplates(ACME, true);

const DIGEST_LINK = "https://www.reflet.app/dashboard/acme/feedback";

export const TEAM_TEMPLATES: Template[] = [
  { email: InvitationEmail({}), name: "invitation" },
  { email: VerificationEmail({}), name: "verification" },
  { email: PasswordResetEmail({}), name: "password reset" },
  {
    email: PlatformAlertEmail({
      details: ["Bounce rate is 7%."],
      title: "Email delivery needs a look",
    }),
    name: "platform alert",
  },
  { email: NewFeedbackAlertEmail({}), name: "new feedback" },
  { email: SupportInboxAlertEmail({}), name: "inbox alert" },
  { email: SupportForwardingTestEmail({}), name: "forwarding test" },
  {
    email: WeeklyDigestEmail({
      newFeedbackCount: 4,
      statusChanges: [
        {
          from: "Backlog",
          title: "Export freezes",
          to: "Planned",
          url: `${DIGEST_LINK}/moved`,
        },
      ],
      topFeedback: [
        {
          status: "open",
          title: "Dark mode",
          url: `${DIGEST_LINK}/popular`,
          voteCount: 9,
        },
      ],
      totalVotes: 31,
    }),
    name: "weekly digest",
  },
];
