import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { ArrowUpRight } from "@phosphor-icons/react";
import { mailboxOf } from "@/features/auth/lib/mailbox";

/** One press to the inbox, for the addresses whose inbox we know. */
export function MailboxLink({ email }: { email: string }) {
  const mailbox = mailboxOf(email);
  if (!mailbox) {
    return null;
  }
  return (
    <ButtonLink
      className="w-full"
      href={mailbox.href}
      rel="noopener"
      size="lg"
      target="_blank"
      variant="solid"
    >
      {`Open ${mailbox.name}`}
      <ArrowUpRight aria-hidden="true" data-icon="inline-end" />
    </ButtonLink>
  );
}
