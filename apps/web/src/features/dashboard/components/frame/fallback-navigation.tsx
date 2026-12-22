"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarMenu,
  SidebarMobileNav,
  SidebarMobileNavItem,
  useSidebar,
} from "@ctrl-ui/react/ui/sidebar";
import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import { ProductIcon } from "@/components/brand/product-icon";
import { RailTile } from "@/features/dashboard/components/rail/tile/rail-tile";
import {
  findActiveSection,
  isPersonalPage,
  workspaceSections,
} from "@/features/dashboard/lib/navigation/sections";

/** The places everybody can open, read from the address and nothing else. */
export function FallbackNavigation({ pathname }: { pathname: string }) {
  const { isMobile } = useSidebar();
  const [, , slug] = pathname.split("/");
  const sections =
    slug && !isPersonalPage(pathname)
      ? workspaceSections({ isAdmin: false, slug })
      : [];
  const activeId = findActiveSection(sections, pathname)?.id;

  if (isMobile) {
    return (
      <SidebarMobileNav aria-label="Sections" className="order-last">
        {sections.map(({ href, id, label }) => (
          <SidebarMobileNavItem
            isActive={id === activeId}
            key={id}
            render={<Link href={href} />}
          >
            <ProductIcon active={id === activeId} name={id} />
            <Text as="span" size="micro" weight="medium">
              {label}
            </Text>
          </SidebarMobileNavItem>
        ))}
      </SidebarMobileNav>
    );
  }

  return (
    <Sidebar collapsible="icon" label="Navigation">
      <SidebarContent>
        <div aria-hidden="true" className="h-11 shrink-0" />
        <SidebarMenu aria-label="Sections" className="items-center gap-1.5">
          {sections.map(({ href, id, label }) => (
            <RailTile
              icon={id}
              isActive={id === activeId}
              key={id}
              label={label}
              render={<Link href={href} />}
            />
          ))}
        </SidebarMenu>
      </SidebarContent>
    </Sidebar>
  );
}
