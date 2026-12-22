import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { ArrowUpRightIcon } from "@phosphor-icons/react";
import type { GmailConfirmation as Confirmation } from "@/features/support-email/lib/support-email-types";

/** Gmail writes to the new address first. Nobody else would ever see that email. */
export function GmailConfirmation({
  confirmation,
}: {
  confirmation: Confirmation;
}) {
  return (
    <div className="bg-well flex flex-col items-start gap-3 rounded-lg p-4">
      <div className="flex min-w-0 flex-col gap-1">
        <Heading level={3} size="heading-4">
          Gmail asks you to confirm forwarding
        </Heading>
        <Text as="p" className="wrap-anywhere" size="label">
          {confirmation.subject}
        </Text>
        <Text
          as="p"
          className="line-clamp-3 wrap-anywhere"
          size="label"
          tone="muted"
        >
          {confirmation.excerpt}
        </Text>
      </div>
      {confirmation.confirmationUrl ? (
        <ButtonLink
          href={confirmation.confirmationUrl}
          rel="noopener noreferrer"
          size="sm"
          target="_blank"
          variant="surface"
        >
          Confirm in Gmail
          <ArrowUpRightIcon aria-hidden="true" />
        </ButtonLink>
      ) : null}
    </div>
  );
}
