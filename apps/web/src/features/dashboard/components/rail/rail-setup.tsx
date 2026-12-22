"use client";

import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import Link from "next/link";
import { RailTile } from "@/features/dashboard/components/rail/tile/rail-tile";
import { SetupRing } from "@/features/onboarding/components/setup-ring";
import { useSetupProgress } from "@/features/onboarding/hooks/use-setup-progress";

interface RailSetupProps {
  org: MemberOrganization | undefined;
  pathname: string;
}

/** The way back to Getting started. Leaves the rail with the last step. */
export function RailSetup({ org, pathname }: RailSetupProps) {
  const progress = useSetupProgress(org);
  if (!progress) {
    return null;
  }
  const { done, href, total } = progress;
  return (
    <RailTile
      detail={`${done} of ${total} done`}
      icon={<SetupRing done={done} total={total} />}
      isActive={pathname === href}
      label="Getting started"
      render={<Link href={href} />}
    />
  );
}
