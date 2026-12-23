import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";

interface LinkStepProps {
  action: string;
  children: React.ReactNode;
  href: string;
}

/** A step that is done on a page of its own. */
export function LinkStep({ action, children, href }: LinkStepProps) {
  return (
    <div className="flex flex-col items-start gap-3">
      <Text as="p" className="text-pretty" tone="muted">
        {children}
      </Text>
      <ButtonLink render={<Link href={href} />} variant="surface">
        {action}
      </ButtonLink>
    </div>
  );
}
