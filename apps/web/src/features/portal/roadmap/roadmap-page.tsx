"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { FlagBannerIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ProductIcon } from "@/components/brand/product-icon";
import { ChoiceBar } from "@/components/list/choices/choice-bar";
import { EmptyState } from "@/components/state/empty-state";
import { usePortal } from "@/features/portal/hooks/use-portal";
import type { PortalLinks } from "@/features/portal/lib/portal-links";
import type {
  Portal,
  PortalRequest,
} from "@/features/portal/lib/portal-request";
import { InReview } from "@/features/portal/roadmap/in-review";
import { RoadmapLane } from "@/features/portal/roadmap/roadmap-lane";
import type {
  PhaseLane,
  Roadmap,
} from "@/features/portal/roadmap/roadmap-phases";
import {
  openingPhase,
  phaseIn,
  toPhases,
} from "@/features/portal/roadmap/roadmap-phases";
import { PortalPageHead } from "@/features/portal/shell/frame/page-head";
import { PortalPage } from "@/features/portal/shell/frame/portal-frame";
import { ReleaseUpdates } from "@/features/portal/updates/release-updates";

export interface RoadmapSeed {
  hasMilestones: boolean;
  roadmap: Roadmap;
}

function RoadmapSkeleton() {
  return (
    <div className="grid gap-5 md:grid-cols-3" role="status">
      <span className="sr-only">Loading the roadmap</span>
      {["planned", "now", "shipped"].map((lane) => (
        <div className="flex flex-col gap-2.5 max-md:last:hidden" key={lane}>
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-32 w-full" shape="panel" />
          <Skeleton className="h-32 w-full" shape="panel" />
        </div>
      ))}
    </div>
  );
}

function Lanes({ lanes, links }: { lanes: PhaseLane[]; links: PortalLinks }) {
  const chosen = phaseIn(useSearchParams().get("phase")) ?? openingPhase(lanes);
  return (
    <div className="flex flex-col gap-4">
      <ChoiceBar
        className="self-start md:hidden"
        label="Part of the roadmap"
        onValueChange={(phase) =>
          window.history.replaceState(null, "", `?phase=${phase}`)
        }
        options={lanes.map(({ label, phase, total }) => ({
          label: `${label} ${total}`,
          value: phase,
        }))}
        value={chosen}
      />
      <div className="md:grid md:grid-cols-3">
        {lanes.map((lane) => (
          <RoadmapLane
            isOpenOnPhone={lane.phase === chosen}
            key={lane.phase}
            lane={lane}
            links={links}
          />
        ))}
      </div>
    </div>
  );
}

function NoRoadmap({ home, name }: { home: string; name: string }) {
  return (
    <EmptyState
      action={
        <ButtonLink render={<Link href={home} />} size="lg" variant="surface">
          Share an idea
        </ButtonLink>
      }
      description={`${name} hasn’t put anything on the roadmap yet. Tell them what should be first.`}
      icon={<ProductIcon name="roadmap" />}
      title="Nothing planned yet"
    />
  );
}

function ReadyRoadmap({
  portal,
  seed,
}: {
  portal: Portal;
  seed: RoadmapSeed | null;
}) {
  const { links, org } = portal;
  const args = { organizationId: org._id };
  const roadmap =
    useQuery(api.feedback.portal.listRoadmap, args) ?? seed?.roadmap;
  const milestones = useQuery(api.organizations.milestones.list, {
    ...args,
    publicOnly: true,
  });
  const hasMilestones =
    milestones === undefined ? seed?.hasMilestones : milestones.length > 0;
  const lanes = roadmap && toPhases(roadmap);
  const isEmpty = lanes?.every(({ total }) => total === 0);
  return (
    <PortalPage className="gap-5 md:gap-4">
      <PortalPageHead
        actions={
          <>
            {hasMilestones ? (
              <ButtonLink
                className="pointer-coarse:min-h-11"
                render={<Link href={links.milestones} />}
                size="md"
                variant="surface"
              >
                <FlagBannerIcon aria-hidden="true" />
                All milestones
              </ButtonLink>
            ) : null}
            <ReleaseUpdates
              label="Get updates"
              mark="bell"
              portal={portal}
              variant="solid"
            />
          </>
        }
        title="Product plans"
      >
        What {org.name} is building next, and what just shipped.
      </PortalPageHead>
      {lanes === undefined ? <RoadmapSkeleton /> : null}
      {lanes && isEmpty ? (
        <NoRoadmap home={links.home} name={org.name} />
      ) : null}
      {lanes && !isEmpty ? <Lanes lanes={lanes} links={links} /> : null}
      {roadmap ? (
        <div className="pt-8">
          <InReview inReview={roadmap.inReview} links={links} />
        </div>
      ) : null}
    </PortalPage>
  );
}

/** Where the product is going, and the proof that it got somewhere. */
export function RoadmapPage({
  request,
  seed,
}: {
  request: PortalRequest;
  seed: RoadmapSeed | null;
}) {
  const portal = usePortal(request);
  return portal ? <ReadyRoadmap portal={portal} seed={seed} /> : null;
}
