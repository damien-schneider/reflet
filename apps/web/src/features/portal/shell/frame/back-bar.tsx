"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useWayBack } from "@/features/portal/hooks/use-portal-pages";

/** The way up from a page about one thing, and what can be done with it. */
export function BackBar({
  children,
  href,
  label,
}: {
  children?: React.ReactNode;
  href: string;
  /** Where it leads: "Feedback". */
  label: string;
}) {
  const goBack = useWayBack(href);
  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <ButtonLink
        className="-ms-2.5 pointer-coarse:min-h-11"
        render={<Link href={href} onClick={goBack} />}
        variant="quiet"
      >
        <ArrowLeftIcon aria-hidden="true" />
        <span className="sr-only">Back to</span> {label}
      </ButtonLink>
      {children ? (
        <div className="flex min-w-0 items-center gap-2">{children}</div>
      ) : null}
    </div>
  );
}
