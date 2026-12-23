"use client";

import {
  SidebarMobileNav,
  SidebarMobileNavItem,
  SidebarMobileTrigger,
} from "@ctrl-ui/react/ui/sidebar";
import { Text } from "@ctrl-ui/react/ui/typography";
import { List } from "@phosphor-icons/react";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useAtomValue } from "jotai";
import Link from "next/link";
import { ProductIcon } from "@/components/brand/product-icon";
import { SignalMark } from "@/features/dashboard/components/signal/signal-mark";
import { useSectionSignals } from "@/features/dashboard/hooks/use-section-signals";
import type { SectionId } from "@/features/dashboard/lib/navigation/section-table";
import type { Section } from "@/features/dashboard/lib/navigation/sections";
import { findActiveSection } from "@/features/dashboard/lib/navigation/sections";
import type { SectionSignal } from "@/features/dashboard/lib/navigation/waiting";
import { feedbackTriggerAtom } from "@/features/dashboard/store/feedback-trigger";

/** The four a team opens many times a day. The rest is one press further. */
const ON_THE_BAR: readonly SectionId[] = [
  "inbox",
  "feedback",
  "roadmap",
  "changelog",
];

interface PhoneBarProps {
  org: MemberOrganization | undefined;
  pathname: string;
  sections: readonly Section[];
}

function BarItem({
  isActive,
  section: { href, id, label },
  signal,
}: {
  isActive: boolean;
  section: Section;
  signal: SectionSignal | undefined;
}) {
  const waits = signal?.tone === "waiting" ? signal.detail : undefined;
  return (
    <SidebarMobileNavItem isActive={isActive} render={<Link href={href} />}>
      <SignalMark tone={waits ? "waiting" : undefined}>
        <ProductIcon active={isActive} className="size-5.5" name={id} />
      </SignalMark>
      {/* On the narrowest phones "Changelog" needs the padding too. */}
      <Text as="span" className="-mx-1 max-w-none" size="micro" weight="medium">
        {label}
      </Text>
      {waits ? <span className="sr-only">, {waits}</span> : null}
    </SidebarMobileNavItem>
  );
}

/** The rail of a phone, where a thumb reaches it. */
export function PhoneBar({ org, pathname, sections }: PhoneBarProps) {
  const signals = useSectionSignals(org?._id);
  const feedbackTrigger = useAtomValue(feedbackTriggerAtom);
  const activeId = findActiveSection(sections, pathname)?.id;
  const shown = sections.filter(({ id }) => ON_THE_BAR.includes(id));
  const isElsewhere =
    shown.length > 0 && !shown.some(({ id }) => id === activeId);

  return (
    <SidebarMobileNav aria-label="Sections" id="phone-bar">
      {shown.map((section) => (
        <BarItem
          isActive={section.id === activeId}
          key={section.id}
          section={section}
          signal={signals[section.id]}
        />
      ))}
      <SidebarMobileTrigger
        data-active={isElsewhere || undefined}
        ref={feedbackTrigger?.ref}
      >
        <List aria-hidden="true" className="size-5.5" />
        <Text as="span" size="micro" weight="medium">
          Menu
        </Text>
      </SidebarMobileTrigger>
    </SidebarMobileNav>
  );
}
