import { Text, TextLink } from "@ctrl-ui/react/ui/typography";

/** An answer in Reflet does not reach somebody without an account. */
export function ContactLine({ email }: { email: string }) {
  return (
    <Text size="label" tone="muted">
      Write to them at <TextLink href={`mailto:${email}`}>{email}</TextLink>
    </Text>
  );
}
