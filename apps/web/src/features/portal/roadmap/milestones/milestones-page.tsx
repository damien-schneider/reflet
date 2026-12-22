"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import { useId } from "react";
import { GroupHead } from "@/components/list/group-head";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { EmptyState } from "@/components/state/empty-state";
import { usePortal } from "@/features/portal/hooks/use-portal";
import type { PortalLinks } from "@/features/portal/lib/portal-links";
import type {
  Portal,
  PortalRequest,
} from "@/features/portal/lib/portal-request";
import { MilestoneEntry } from "@/features/portal/roadmap/milestones/milestone-entry";
import { BackBar } from "@/features/portal/shell/frame/back-bar";
import { PortalPageHead } from "@/features/portal/shell/frame/page-head";
import { PortalColumn } from "@/features/portal/shell/frame/portal-column";
import type { BoardMilestone } from "@/features/roadmap/lib/board";
import type { MilestoneGroup } from "@/features/roadmap/lib/milestones/milestone-time";
import { groupMilestones } from "@/features/roadmap/lib/milestones/milestone-time";

function MilestoneSection({
  group: { label, milestones },
  links,
}: {
  group: MilestoneGroup;
  links: PortalLinks;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <GroupHead count={milestones.length} id={id} label={label} />
      <div className="flex flex-col gap-10">
        {milestones.map((milestone) => (
          <MilestoneEntry
            key={milestone._id}
            links={links}
            milestone={milestone}
          />
        ))}
      </div>
    </section>
  );
}

function NoMilestones({ roadmap }: { roadmap: string }) {
  return (
    <EmptyState
      action={
        <ButtonLink
          render={<Link href={roadmap} />}
          size="lg"
          variant="surface"
        >
          See the roadmap
        </ButtonLink>
      }
      description="Ideas that ship together will be grouped here."
      title="No milestones yet"
    />
  );
}

function ReadyMilestones({
  portal: { links, org },
  seed,
}: {
  portal: Portal;
  seed: BoardMilestone[] | null;
}) {
  const milestones =
    useQuery(api.organizations.milestones.list, {
      organizationId: org._id,
      publicOnly: true,
    }) ??
    seed ??
    undefined;
  return (
    <PortalColumn>
      <BackBar href={links.roadmap} label="Roadmap" />
      <div className="mt-3 flex flex-col gap-8">
        <PortalPageHead title="Milestones">
          What {org.name} plans to ship together, soonest first.
        </PortalPageHead>
        {milestones === undefined ? (
          <ListSkeleton label="Loading milestones" rows={4} shape="request" />
        ) : null}
        {milestones?.length === 0 ? (
          <NoMilestones roadmap={links.roadmap} />
        ) : null}
        {groupMilestones(milestones ?? []).map((group) => (
          <MilestoneSection group={group} key={group.id} links={links} />
        ))}
      </div>
    </PortalColumn>
  );
}

/** The plan by date, for people who ask "when". */
export function MilestonesPage({
  request,
  seed,
}: {
  request: PortalRequest;
  seed: BoardMilestone[] | null;
}) {
  const portal = usePortal(request);
  return portal ? <ReadyMilestones portal={portal} seed={seed} /> : null;
}
