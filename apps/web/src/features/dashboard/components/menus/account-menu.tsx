"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { BellSimple, SignOut, UserCircle } from "@phosphor-icons/react";
import { useSignOut } from "@/features/auth/hooks/use-sign-out";
import { HelpItems } from "@/features/dashboard/components/menus/help-items";
import { MenuLink } from "@/features/dashboard/components/menus/menu-link";
import { ThemeSubmenu } from "@/features/dashboard/components/menus/theme-submenu";
import type { Person } from "@/lib/person";

interface AccountMenuProps {
  person: Person;
  side: "right" | "top";
  /** The button that opens it. */
  trigger: React.ReactElement;
}

/** What belongs to you rather than to a workspace, and help with Reflet. */
export function AccountMenu({ person, side, trigger }: AccountMenuProps) {
  const signOut = useSignOut();
  const leave = async () => {
    if (await signOut()) {
      window.location.href = "/";
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={trigger} />
      <DropdownMenuContent
        align="end"
        className="w-64 max-w-[calc(100vw-2rem)]"
        side={side}
        sideOffset={8}
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate">
            {person.email ?? "Your account"}
          </DropdownMenuLabel>
          <MenuLink
            href="/dashboard/account"
            icon={<UserCircle aria-hidden="true" />}
          >
            Account settings
          </MenuLink>
          <MenuLink
            href="/dashboard/account?tab=notifications"
            icon={<BellSimple aria-hidden="true" />}
          >
            Notification settings
          </MenuLink>
          <ThemeSubmenu />
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <HelpItems />
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={leave}>
          <SignOut aria-hidden="true" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
