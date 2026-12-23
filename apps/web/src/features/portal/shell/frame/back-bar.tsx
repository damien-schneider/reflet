"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useWayBack } from "@/features/portal/hooks/use-portal-pages";

export interface WayBack {
  href: string;
  /** Where it leads: "Feedback". */
  label: string;
}

/** The way up beside the title of a page. */
export function BackButton({ href, label }: WayBack) {
  const goBack = useWayBack(href);
  return (
    <ButtonLink
      aria-label={`Back to ${label}`}
      className="shrink-0 pointer-coarse:size-11"
      iconOnly
      render={<Link href={href} onClick={goBack} />}
      size="md"
      variant="surface"
    >
      <ArrowLeftIcon aria-hidden="true" />
    </ButtonLink>
  );
}

/** The way up, spelled out where the title comes later. */
export function BackLink({ href, label }: WayBack) {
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

/** What stands above a title, centered where other pages have their title. */
export function TopBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="-mt-1.5 flex min-h-11 items-center justify-between gap-4 *:first:self-center sm:-mt-1">
      {children}
    </div>
  );
}

/** The way up from a page about one thing, and what can be done with it. */
export function BackBar({
  children,
  ...way
}: WayBack & { children?: React.ReactNode }) {
  return (
    <TopBar>
      <BackLink {...way} />
      {children ? (
        <div className="flex min-w-0 items-center gap-2">{children}</div>
      ) : null}
    </TopBar>
  );
}
