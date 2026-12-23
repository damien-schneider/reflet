import { Text } from "@ctrl-ui/react/ui/typography";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { ForwardingForm } from "@/features/support-email/components/receive/forwarding-form";
import { ForwardingTest } from "@/features/support-email/components/receive/forwarding-test";
import { GmailConfirmation } from "@/features/support-email/components/receive/gmail-confirmation";
import type { SupportEmailSettings } from "@/features/support-email/lib/support-email-types";

interface ForwardingProps {
  organizationId: Id<"organizations">;
  settings: SupportEmailSettings;
}

export function Forwarding({ organizationId, settings }: ForwardingProps) {
  if (!settings.inboundAddress) {
    return (
      <Text as="p" size="label" tone="muted">
        Create the address above first.
      </Text>
    );
  }
  const { forwardingAddress, forwardingVerifiedAt, gmailConfirmation } =
    settings;
  return (
    <div className="flex flex-col gap-4">
      <ForwardingForm
        current={forwardingAddress}
        organizationId={organizationId}
      />
      {gmailConfirmation && !forwardingVerifiedAt ? (
        <GmailConfirmation confirmation={gmailConfirmation} />
      ) : null}
      {forwardingAddress ? (
        <ForwardingTest
          address={forwardingAddress}
          organizationId={organizationId}
          verifiedAt={forwardingVerifiedAt}
        />
      ) : null}
    </div>
  );
}
