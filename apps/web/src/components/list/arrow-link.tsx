import { cn } from "@ctrl-ui/react/lib/cn";
import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { CaretRight } from "@phosphor-icons/react/ssr";
import Link from "next/link";

interface ArrowLinkProps {
  children: React.ReactNode;
  /** Layout only. */
  className?: string;
  href: string;
}

/** A quiet way to more of the same: "18 closed this week ›". */
export function ArrowLink({ children, className, href }: ArrowLinkProps) {
  return (
    <ButtonLink
      className={cn(
        "[--cui-button-gap:0.125rem] [--cui-button-padding-inline:0px]",
        className
      )}
      render={<Link href={href} />}
      variant="quiet"
    >
      {children}
      <CaretRight aria-hidden="true" />
    </ButtonLink>
  );
}
