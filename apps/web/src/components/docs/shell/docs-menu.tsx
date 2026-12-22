"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId } from "react";
import type { DocsGroup } from "@/components/docs/catalogue/navigation";
import { DOCS_NAVIGATION } from "@/components/docs/catalogue/navigation";

interface DocsMenuProps {
  onNavigate?: () => void;
}

function MenuGroup({
  group: { pages, title },
  onNavigate,
  pathname,
}: DocsMenuProps & { group: DocsGroup; pathname: string }) {
  const headingId = useId();
  return (
    <div className="flex flex-col gap-1">
      <div className="px-2.5" id={headingId}>
        <Text as="p" size="caption" tone="muted" weight="medium">
          {title}
        </Text>
      </div>
      <ul aria-labelledby={headingId} className="flex flex-col gap-px">
        {pages.map(({ href, label }) => {
          const isCurrent = pathname === href;
          return (
            <li key={href}>
              <Link
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "focus-visible:outline-ring ease-standard flex min-h-7.5 items-center rounded-sm px-2.5 transition-colors duration-(--duration-fast) focus-visible:outline-2 pointer-coarse:min-h-11",
                  isCurrent ? "bg-selected" : "hover:bg-hover"
                )}
                href={href}
                onClick={onNavigate}
              >
                <Text
                  size="label"
                  tone={isCurrent ? "foreground" : "muted"}
                  weight={isCurrent ? "medium" : "normal"}
                >
                  {label}
                </Text>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Every page of the docs, in groups. The same on a phone and beside a page. */
export function DocsMenu({ onNavigate }: DocsMenuProps) {
  const pathname = usePathname();
  return (
    <nav aria-label="Documentation" className="flex flex-col gap-5.5">
      {DOCS_NAVIGATION.map((group) => (
        <MenuGroup
          group={group}
          key={group.title}
          onNavigate={onNavigate}
          pathname={pathname}
        />
      ))}
    </nav>
  );
}
