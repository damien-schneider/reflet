"use client";

import { SidebarMenu } from "@ctrl-ui/react/ui/sidebar";
import { useAtomValue } from "jotai";
import Link from "next/link";
import { RailTile } from "@/features/dashboard/components/rail/tile/rail-tile";
import type { SectionGroup } from "@/features/dashboard/lib/navigation/section-table";
import type { Section } from "@/features/dashboard/lib/navigation/sections";
import {
  GROUP_LABELS,
  sectionsIn,
} from "@/features/dashboard/lib/navigation/sections";
import type { sectionSignals } from "@/features/dashboard/lib/navigation/waiting";
import { goKeyArmedAtom } from "@/store/dashboard-atoms";

interface RailSectionsProps {
  activeId?: Section["id"];
  group: SectionGroup;
  sections: readonly Section[];
  signals: ReturnType<typeof sectionSignals>;
}

export function RailSections({
  activeId,
  group,
  sections,
  signals,
}: RailSectionsProps) {
  const isArmed = useAtomValue(goKeyArmedAtom);
  const members = sectionsIn(sections, group);
  if (members.length === 0) {
    return null;
  }

  return (
    <SidebarMenu
      aria-label={GROUP_LABELS[group]}
      className="items-center gap-1.5"
    >
      {members.map(({ goKey, href, id, label }) => (
        <RailTile
          detail={signals[id]?.detail}
          goKey={isArmed ? goKey : undefined}
          icon={id}
          isActive={id === activeId}
          key={id}
          keys={`G ${goKey.toUpperCase()}`}
          label={label}
          render={<Link href={href} />}
          tone={signals[id]?.tone}
        />
      ))}
    </SidebarMenu>
  );
}
