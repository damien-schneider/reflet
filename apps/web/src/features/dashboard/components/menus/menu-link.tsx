"use client";

import {
  DropdownMenuItem,
  DropdownMenuShortcut,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { useSidebar } from "@ctrl-ui/react/ui/sidebar";
import { ArrowUpRight } from "@phosphor-icons/react";
import Link from "next/link";

interface MenuLinkProps {
  children: React.ReactNode;
  /** At the end of the row, e.g. a count. */
  detail?: React.ReactNode;
  href: string;
  icon?: React.ReactNode;
  isCurrent?: boolean;
  /** Leaves the dashboard. Says so, and keeps this page open. */
  isNewTab?: boolean;
}

/** A row of a menu that goes somewhere, and closes what it was opened from. */
export function MenuLink({
  children,
  detail,
  href,
  icon,
  isCurrent,
  isNewTab = false,
}: MenuLinkProps) {
  const { setOpenMobile } = useSidebar();
  const target = isNewTab ? { rel: "noopener", target: "_blank" } : undefined;

  return (
    <DropdownMenuItem
      aria-current={isCurrent ? "page" : undefined}
      render={
        <Link href={href} {...target} onNavigate={() => setOpenMobile(false)} />
      }
    >
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {detail ? <DropdownMenuShortcut>{detail}</DropdownMenuShortcut> : null}
      {isNewTab ? (
        <>
          <ArrowUpRight aria-hidden="true" />
          <span className="sr-only">(opens in a new tab)</span>
        </>
      ) : null}
    </DropdownMenuItem>
  );
}
