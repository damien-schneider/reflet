import {
  EmailAction,
  EmailFallbackLink,
  EmailHeading,
  EmailNote,
  EmailStrong,
  EmailText,
} from "../../layout/content";
import type { CustomerBrandProps } from "../../layout/customer-layout";
import { CustomerLayout } from "../../layout/customer-layout";

interface SubscriptionConfirmationEmailProps extends CustomerBrandProps {
  confirmUrl?: string;
  list?: "changelog" | "status";
}

const LIST_LABELS = {
  changelog: "changelog",
  status: "status updates",
} as const;

export function SubscriptionConfirmationEmail({
  hideBranding,
  organizationLogo,
  organizationName = "Acme",
  list = "changelog",
  confirmUrl = "https://example.com/subscriptions/confirm",
}: SubscriptionConfirmationEmailProps) {
  const listLabel = LIST_LABELS[list];

  return (
    <CustomerLayout
      hideBranding={hideBranding}
      organizationLogo={organizationLogo}
      organizationName={organizationName}
      preview={`Confirm your subscription to ${organizationName} ${listLabel}`}
    >
      <EmailHeading>Confirm your subscription</EmailHeading>
      <EmailText>
        Someone asked to subscribe this address to{" "}
        <EmailStrong>{organizationName}</EmailStrong> {listLabel}. You won’t get
        any emails until you confirm.
      </EmailText>
      <EmailAction href={confirmUrl}>Confirm subscription</EmailAction>
      <EmailFallbackLink href={confirmUrl} />
      <EmailNote>
        If you didn’t ask for this, you can ignore this email.
      </EmailNote>
    </CustomerLayout>
  );
}

export default SubscriptionConfirmationEmail;
