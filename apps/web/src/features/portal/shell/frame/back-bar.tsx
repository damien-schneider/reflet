"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useWayBack } from "@/features/portal/hooks/use-portal-pages";

interface BackLinkProps {
  href: string;
  /** Where it leads: "Feedback". */
  label: string;
}

export function BackLink({ href, label }: BackLinkProps) {
  const goBack = useWayBack(href);
  return (
    <ButtonLink
      className="-ms-2.5 self-start pointer-coarse:min-h-11"
      render={<Link href={href} onClick={goBack} />}
      variant="quiet"
    >
      <ArrowLeftIcon aria-hidden="true" />
      <span className="sr-only">Back to</span> {label}
    </ButtonLink>
  );
}

/** The way up from a page about one thing, and what can be done with it. */
export function BackBar({
  children,
  ...link
}: BackLinkProps & { children?: React.ReactNode }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4 *:first:self-center">
      <BackLink {...link} />
      {children ? (
        <div className="flex min-w-0 items-center gap-2">{children}</div>
      ) : null}
    </div>
  );
}
