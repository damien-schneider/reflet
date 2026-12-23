"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { CaretDown, Check } from "@phosphor-icons/react";
import Link from "next/link";

interface SectionMenuPage {
  href: string;
  label: string;
}

interface SectionMenuProps {
  current: SectionMenuPage;
  /** The section, e.g. "Settings". */
  label: string;
  pages: readonly SectionMenuPage[];
}

/**
 * "Portal ⌄": the other pages of a section, one press away. Goes in the last
 * crumb of a TopBar.
 */
export function SectionMenu({ current, label, pages }: SectionMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label={`${label}: ${current.label}`}
            className="max-w-full [--cui-button-gap:0.25rem] [--cui-button-padding-inline:0.5rem]"
            variant="ghost"
          >
            <span className="truncate">{current.label}</span>
            <CaretDown aria-hidden="true" />
          </Button>
        }
      />
      <DropdownMenuContent align="start" className="min-w-44">
        {pages.map((page) => {
          const isCurrent = page.href === current.href;
          return (
            <DropdownMenuItem
              aria-current={isCurrent ? "page" : undefined}
              className="pointer-coarse:min-h-11"
              key={page.href}
              render={<Link href={page.href} />}
            >
              <span className="flex-1">{page.label}</span>
              {isCurrent ? <Check aria-hidden="true" /> : null}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
