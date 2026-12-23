"use client";

import { usePathname } from "next/navigation";
import { SectionMenu } from "@/components/page/section/section-menu";
import { TopBar } from "@/components/page/top-bar";
import {
  findActivePage,
  findActiveSection,
  workspaceSections,
} from "@/features/dashboard/lib/navigation/sections";

interface SectionBarProps {
  /** At the end of the bar, e.g. Save and Discard. */
  actions?: React.ReactNode;
  isAdmin: boolean;
  orgSlug: string;
}

/**
 * The bar of a section with several pages: "Settings / Portal ⌄". A page this
 * person came to by a link, but may not change, has its name and no menu.
 */
export function SectionBar({ actions, isAdmin, orgSlug }: SectionBarProps) {
  const pathname = usePathname() ?? "";
  const section = findActiveSection(
    workspaceSections({ isAdmin: true, slug: orgSlug }),
    pathname
  );
  const current = section && findActivePage(section.pages, pathname);

  if (!(section && current)) {
    return <TopBar actions={actions} crumbs={[{ label: "Settings" }]} />;
  }

  const pages = findActiveSection(
    workspaceSections({ isAdmin, slug: orgSlug }),
    pathname
  )?.pages;

  return (
    <TopBar
      actions={actions}
      crumbs={[
        { label: section.label },
        {
          label: current.label,
          menu: pages ? (
            <SectionMenu
              current={current}
              label={section.label}
              pages={pages}
            />
          ) : undefined,
        },
      ]}
    />
  );
}
