"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import type { PortalNavItem } from "@/features/portal/shell/nav/use-portal-nav";

/** Plain words. The page you are on is the one written in ink. */
export function PortalNav({
  items,
  label,
}: {
  items: readonly PortalNavItem[];
  label: string;
}) {
  return (
    <nav aria-label={label} className="hidden md:block">
      <ul className="flex items-center gap-1">
        {items.map((item) => (
          <li key={item.section}>
            <Link
              aria-current={item.isCurrent ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center rounded-md px-3 transition-colors duration-(--duration-fast)",
                item.isCurrent
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
              href={item.href}
            >
              <Text as="span" weight="medium">
                {item.label}
              </Text>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
