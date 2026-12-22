"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAVIGATION_LINKS } from "@/components/marketing/site-links";

export function isCurrentPath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteNavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main navigation" className="max-lg:hidden">
      <ul className="flex items-center gap-7 pl-6">
        {NAVIGATION_LINKS.map((link) => (
          <Text as="li" key={link.href} size="label" weight="medium">
            <Link
              aria-current={
                isCurrentPath(pathname, link.href) ? "page" : undefined
              }
              className="text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground focus-visible:outline-ring rounded-sm py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4"
              href={link.href}
            >
              {link.label}
            </Link>
          </Text>
        ))}
      </ul>
    </nav>
  );
}
