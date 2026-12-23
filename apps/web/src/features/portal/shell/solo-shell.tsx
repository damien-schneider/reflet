import { Text } from "@ctrl-ui/react/ui/typography";
import type { PublicOrganization } from "@reflet/backend/convex/organizations/queries";
import Link from "next/link";
import type { ReactNode } from "react";
import { PortalFrame } from "@/features/portal/shell/frame/portal-frame";
import { PortalMark } from "@/features/portal/shell/portal-mark";
import { portalLookCss } from "@/features/portal-settings/lib/portal-look";

export interface SoloShellProps {
  children: ReactNode;
  /** The portal behind the sign. Left out while it is private. */
  href?: string;
  look?: Pick<PublicOrganization, "portal" | "primaryColor"> | null;
  org?: Pick<PublicOrganization, "logo" | "name">;
}

/**
 * A public page about one thing, opened from a link: a survey, an answer. It
 * wears the workspace's sign and look, and none of the portal's navigation.
 */
export function SoloShell({ children, href, look, org }: SoloShellProps) {
  const sign = org ? (
    <>
      <PortalMark org={org} />
      <Text as="span" className="truncate" size="heading-3" weight="semibold">
        {org.name}
      </Text>
    </>
  ) : null;
  return (
    <div className="flex min-h-dvh flex-col" data-scale="portal">
      {look ? <style>{portalLookCss(look)}</style> : null}
      {sign ? (
        <header>
          <PortalFrame
            className="flex h-14 flex-col justify-center md:h-18"
            width="column"
          >
            {href ? (
              <Link
                className="flex min-h-11 max-w-full min-w-0 items-center gap-2.5 self-start rounded-md"
                href={href}
              >
                {sign}
              </Link>
            ) : (
              <span className="flex min-w-0 items-center gap-2.5">{sign}</span>
            )}
          </PortalFrame>
        </header>
      ) : null}
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
