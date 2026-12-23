"use client";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@ctrl-ui/react/ui/breadcrumb";
import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { ArrowLeft } from "@phosphor-icons/react";
import Link from "next/link";
import { Fragment } from "react";
import { pageTitle } from "@/lib/page-title";

interface Crumb {
  href?: string;
  label: string;
  /** Replaces the label, e.g. a TextMenu that jumps to a sibling page. */
  menu?: React.ReactNode;
}

interface TopBarProps {
  actions?: React.ReactNode;
  back?: { href: string; label: string };
  /** From the section to this page. The last one is where you are. */
  crumbs: readonly Crumb[];
  /**
   * What the browser tab says, on a page about one thing: the title of a
   * request. The frame of the dashboard names every other page.
   */
  tabName?: string;
}

function CrumbContent({ crumb, isLast }: { crumb: Crumb; isLast: boolean }) {
  if (crumb.menu) {
    return <span className="-ms-2 flex min-w-0">{crumb.menu}</span>;
  }
  if (isLast) {
    return (
      <BreadcrumbPage className="truncate" title={crumb.label}>
        {crumb.label}
      </BreadcrumbPage>
    );
  }
  if (crumb.href) {
    return (
      <BreadcrumbLink className="min-w-0" render={<Link href={crumb.href} />}>
        <span className="block truncate">{crumb.label}</span>
      </BreadcrumbLink>
    );
  }
  return <span className="truncate">{crumb.label}</span>;
}

/**
 * The 56px bar of a detail page. It has no fill of its own: the page behind it
 * draws a ScrollFade. On a phone the plain last crumb gives way to the title
 * right below it, which leaves "← Feedback" and the actions.
 */
export function TopBar({ actions, back, crumbs, tabName }: TopBarProps) {
  const lastIndex = crumbs.length - 1;
  const lastYieldsOnPhone = lastIndex > 0 && !crumbs[lastIndex]?.menu;
  // The section keeps its whole name, unless a phone leaves it alone on the bar.
  const sectionClass = lastYieldsOnPhone
    ? "max-sm:min-w-0 sm:shrink-0"
    : "shrink-0";

  return (
    <div className="flex h-14 w-full min-w-0 items-center gap-2 ps-3 pe-4">
      {tabName ? <title>{pageTitle(tabName)}</title> : null}
      {back ? (
        <ButtonLink
          aria-label={`Back to ${back.label}`}
          iconOnly
          render={<Link href={back.href} />}
          size="sm"
          variant="ghost"
        >
          <ArrowLeft aria-hidden="true" />
        </ButtonLink>
      ) : null}
      <Breadcrumb className={back ? "min-w-0 flex-1" : "ms-2 min-w-0 flex-1"}>
        <BreadcrumbList className="flex-nowrap">
          {crumbs.map((crumb, index) => {
            const isLast = index === lastIndex;
            const phoneClass =
              isLast && lastYieldsOnPhone ? "max-sm:hidden" : undefined;

            return (
              <Fragment key={`${crumb.href ?? ""}${crumb.label}`}>
                {index > 0 ? (
                  <BreadcrumbSeparator className={phoneClass}>
                    <span className="text-faint">/</span>
                  </BreadcrumbSeparator>
                ) : null}
                <BreadcrumbItem
                  className={
                    index === 0 && !isLast
                      ? sectionClass
                      : `min-w-0 ${phoneClass ?? ""}`
                  }
                >
                  <CrumbContent crumb={crumb} isLast={isLast} />
                </BreadcrumbItem>
              </Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
      {actions ? (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}
