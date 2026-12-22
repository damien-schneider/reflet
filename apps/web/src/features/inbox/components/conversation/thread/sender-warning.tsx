import { Text } from "@ctrl-ui/react/ui/typography";
import { WarningCircleIcon } from "@phosphor-icons/react/ssr";
import type { InboxMessage } from "@/features/inbox/lib/inbox-types";

const warningFor = (email: InboxMessage["email"]): string | null => {
  if (email?.direction !== "inbound") {
    return null;
  }
  if (email.senderMismatch) {
    return email.senderAuthenticated
      ? `Sent from ${email.from}, another address than the one you write to.`
      : `Sent from ${email.from}, another address, and the sender could not be checked.`;
  }
  return email.senderAuthenticated
    ? null
    : "The sender of this email could not be checked. Be careful with links and requests.";
};

/** Somebody else may have written this one. Say so before anybody answers. */
export function SenderWarning({ email }: Pick<InboxMessage, "email">) {
  const warning = warningFor(email);
  if (!warning) {
    return null;
  }
  return (
    <span className="flex items-start gap-1.5">
      <WarningCircleIcon
        aria-hidden="true"
        className="text-warning-text mt-0.5 size-3.5 shrink-0"
      />
      <Text as="span" size="caption" tone="warning">
        {warning}
      </Text>
    </span>
  );
}
