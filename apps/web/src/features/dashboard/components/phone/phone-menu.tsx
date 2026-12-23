"use client";

import {
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@ctrl-ui/react/ui/sidebar";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useSetAtom } from "jotai";
import { ProductIcon } from "@/components/brand/product-icon";
import { PhoneMenuFoot } from "@/features/dashboard/components/phone/phone-menu-foot";
import { PhoneMenuRow } from "@/features/dashboard/components/phone/phone-menu-row";
import { SignalDot } from "@/features/dashboard/components/signal/signal-dot";
import {
  useLeaveMenu,
  useOpenAfterMenu,
} from "@/features/dashboard/hooks/use-leave-menu";
import { useSectionSignals } from "@/features/dashboard/hooks/use-section-signals";
import type { SectionGroup } from "@/features/dashboard/lib/navigation/section-table";
import type { Section } from "@/features/dashboard/lib/navigation/sections";
import {
  findActiveSection,
  GROUP_LABELS,
  sectionsIn,
} from "@/features/dashboard/lib/navigation/sections";
import type { SectionSignal } from "@/features/dashboard/lib/navigation/waiting";
import { SetupRing } from "@/features/onboarding/components/setup-ring";
import { useSetupProgress } from "@/features/onboarding/hooks/use-setup-progress";
import { commandPaletteOpenAtom } from "@/store/dashboard-atoms";

const GROUPS: readonly SectionGroup[] = ["hear", "decide", "tell", "manage"];

function SearchRow() {
  const setSearchOpen = useSetAtom(commandPaletteOpenAtom);
  const leaveMenu = useLeaveMenu();
  return (
    <div className="px-2">
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            className="h-11 [--cui-sidebar-menu-button-background:var(--well)]"
            onClick={() => leaveMenu(() => setSearchOpen(true))}
          >
            <ProductIcon className="size-5" name="search" />
            <span>Search</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </div>
  );
}

/** The dot and the words, or only the words when nothing waits. */
function RowSignal({ signal: { detail, tone } }: { signal: SectionSignal }) {
  return (
    <>
      {tone ? <SignalDot tone={tone} /> : null}
      <span className="truncate">{detail}</span>
    </>
  );
}

interface PhoneMenuProps {
  org: MemberOrganization | undefined;
  pathname: string;
  sections: readonly Section[];
}

/** Everything the rail has, in words, in the sheet that Menu opens. */
export function PhoneMenu({ org, pathname, sections }: PhoneMenuProps) {
  const signals = useSectionSignals(org?._id);
  const progress = useSetupProgress(org);
  const activeId = findActiveSection(sections, pathname)?.id;
  useOpenAfterMenu();

  return (
    <SidebarContent>
      <SearchRow />
      {progress ? (
        <div className="px-2">
          <SidebarMenu>
            <PhoneMenuRow
              href={progress.href}
              icon={<SetupRing done={progress.done} total={progress.total} />}
              isActive={pathname === progress.href}
              label="Getting started"
            >
              {progress.done} of {progress.total}
            </PhoneMenuRow>
          </SidebarMenu>
        </div>
      ) : null}
      {GROUPS.map((group) => {
        const members = sectionsIn(sections, group);
        return members.length > 0 ? (
          <SidebarGroup key={group}>
            <SidebarGroupLabel>{GROUP_LABELS[group]}</SidebarGroupLabel>
            <SidebarMenu aria-label={GROUP_LABELS[group]}>
              {members.map(({ href, id, label }) => {
                const signal = signals[id];
                const isActive = id === activeId;
                return (
                  <PhoneMenuRow
                    href={href}
                    icon={
                      <ProductIcon
                        active={isActive}
                        className="size-5"
                        name={id}
                      />
                    }
                    isActive={isActive}
                    key={id}
                    label={label}
                  >
                    {signal ? <RowSignal signal={signal} /> : null}
                  </PhoneMenuRow>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        ) : null;
      })}
      <PhoneMenuFoot org={org} />
    </SidebarContent>
  );
}
