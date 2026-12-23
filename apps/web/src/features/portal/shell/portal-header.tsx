"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import type { Portal } from "@/features/portal/lib/portal-request";
import { PortalFrame } from "@/features/portal/shell/frame/portal-frame";
import { PortalAccount } from "@/features/portal/shell/nav/portal-account";
import { PortalMenu } from "@/features/portal/shell/nav/portal-menu";
import { PortalNav } from "@/features/portal/shell/nav/portal-nav";
import { usePortalNav } from "@/features/portal/shell/nav/use-portal-nav";
import type { PortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { PortalMark } from "@/features/portal/shell/portal-mark";

interface PortalHeaderProps {
  hasStatusPage: boolean;
  portal: Portal;
  viewer: PortalViewer;
}

export function PortalHeader({
  hasStatusPage,
  portal,
  viewer,
}: PortalHeaderProps) {
  const { links, org } = portal;
  const items = usePortalNav(portal, hasStatusPage);
  return (
    <header>
      <PortalFrame className="grid h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 md:h-18 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <Link
          className="flex min-h-11 max-w-full min-w-0 items-center gap-2.5 justify-self-start rounded-md"
          href={links.home}
        >
          <PortalMark org={org} />
          <Text
            as="span"
            className="truncate"
            size="heading-3"
            weight="semibold"
          >
            {org.name}
          </Text>
        </Link>
        <PortalNav items={items} label={`${org.name} pages`} />
        <div className="flex items-center gap-1 justify-self-end">
          <PortalAccount portal={portal} viewer={viewer} />
          <PortalMenu items={items} name={org.name} />
        </div>
      </PortalFrame>
    </header>
  );
}
