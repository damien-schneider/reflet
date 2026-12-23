"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  ArrowSquareInIcon,
  SignOutIcon,
  UserCircleIcon,
} from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useSetAtom } from "jotai";
import Link from "next/link";
import { ProductIcon } from "@/components/brand/product-icon";
import { PersonAvatar } from "@/components/person/person-avatar";
import { accountPageHref } from "@/features/account/lib/account-pages";
import { useSignOut } from "@/features/auth/hooks/use-sign-out";
import { ThemeSubmenu } from "@/features/dashboard/components/menus/theme-submenu";
import { NotificationsPopover } from "@/features/notifications/notifications-popover";
import type { Portal } from "@/features/portal/lib/portal-request";
import type { PortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { signInForAtom } from "@/store/portal";

/** The team has its own account pages. A customer stays with the company. */
const accountHrefs = (
  { links }: Portal,
  isTeam: boolean
): Record<"notifications" | "profile", string> =>
  isTeam
    ? {
        notifications: accountPageHref("notifications"),
        profile: accountPageHref("profile"),
      }
    : {
        notifications: links.notificationSettings,
        profile: links.account,
      };

function PortalNotifications({ settingsHref }: { settingsHref: string }) {
  const unread = useQuery(api.notifications.queries.getUnreadCount) ?? 0;
  return (
    <NotificationsPopover
      settingsHref={settingsHref}
      side="bottom"
      trigger={
        <Button
          aria-label={
            unread > 0 ? `Notifications, ${unread} unread` : "Notifications"
          }
          className="relative"
          iconOnly
          size="lg"
          variant="ghost"
        >
          <ProductIcon name="notifications" />
          {unread > 0 ? (
            <span
              aria-hidden="true"
              className="bg-ochre ring-background absolute top-2.5 right-2.5 size-2 rounded-full ring-2"
            />
          ) : null}
        </Button>
      }
    />
  );
}

/** The dashboard only answers on our own address, not on a customer's. */
const isOnOurAddress = ({ basePath }: Portal): boolean => basePath !== "";

function AccountMenu({
  portal,
  viewer,
}: {
  portal: Portal;
  viewer: PortalViewer & { kind: "person" };
}) {
  const { isTeam, person } = viewer;
  const signOut = useSignOut();
  const leave = async () => {
    if (await signOut()) {
      window.location.reload();
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label="Your account"
            className="[--cui-button-radius:9999px]"
            iconOnly
            size="lg"
            variant="ghost"
          >
            <PersonAvatar person={person} size={32} />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <Text as="span" className="block truncate" size="label">
              {person.name || person.email}
            </Text>
          </DropdownMenuLabel>
          {isTeam && isOnOurAddress(portal) ? (
            <DropdownMenuItem
              render={<Link href={`/dashboard/${portal.org.slug}`} />}
            >
              <ArrowSquareInIcon aria-hidden="true" />
              Open the dashboard
            </DropdownMenuItem>
          ) : null}
          {isOnOurAddress(portal) ? (
            <DropdownMenuItem
              render={<Link href={accountHrefs(portal, isTeam).profile} />}
            >
              <UserCircleIcon aria-hidden="true" />
              Account settings
            </DropdownMenuItem>
          ) : null}
          <ThemeSubmenu />
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={leave}>
          <SignOutIcon aria-hidden="true" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** You, at the end of the header: your news and your account, or a way in. */
export function PortalAccount({
  portal,
  viewer,
}: {
  portal: Portal;
  viewer: PortalViewer;
}) {
  const signInFor = useSetAtom(signInForAtom);
  if (viewer.kind === "unknown") {
    return <span aria-hidden="true" className="size-11" />;
  }
  if (viewer.kind === "visitor") {
    return (
      <Button onClick={() => signInFor(null)} size="md" variant="surface">
        Sign in
      </Button>
    );
  }
  return (
    <div className="flex items-center gap-1">
      {isOnOurAddress(portal) ? (
        <PortalNotifications
          settingsHref={accountHrefs(portal, viewer.isTeam).notifications}
        />
      ) : null}
      <AccountMenu portal={portal} viewer={viewer} />
    </div>
  );
}
