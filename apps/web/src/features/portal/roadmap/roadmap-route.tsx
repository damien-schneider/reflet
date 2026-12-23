import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { fetchQuery } from "convex/nextjs";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd } from "@/features/portal/lib/portal-json-ld";
import type { PortalSource } from "@/features/portal/lib/portal-request";
import { MilestonesPage } from "@/features/portal/roadmap/milestones/milestones-page";
import {
  MILESTONES,
  ROADMAP,
} from "@/features/portal/roadmap/roadmap-metadata";
import type { RoadmapSeed } from "@/features/portal/roadmap/roadmap-page";
import { RoadmapPage } from "@/features/portal/roadmap/roadmap-page";
import { readPortal, seedOf } from "@/features/portal/server/read-portal";

const readMilestones = (organizationId: Id<"organizations">) =>
  fetchQuery(api.organizations.milestones.list, {
    organizationId,
    publicOnly: true,
  });

const readRoadmap = async (
  organizationId: Id<"organizations">
): Promise<RoadmapSeed> => {
  const [roadmap, milestones] = await Promise.all([
    fetchQuery(api.feedback.portal.listRoadmap, { organizationId }),
    readMilestones(organizationId),
  ]);
  return { hasMilestones: milestones.length > 0, roadmap };
};

export async function RoadmapRoute({ source }: { source: PortalSource }) {
  const request = await readPortal(source);
  const { org } = request;
  const seed = org ? await seedOf(readRoadmap(org._id)) : null;
  return (
    <>
      {org ? (
        <JsonLd
          data={breadcrumbJsonLd(source, [
            { name: org.name, path: "" },
            ROADMAP,
          ])}
        />
      ) : null}
      <RoadmapPage request={request} seed={seed} />
    </>
  );
}

export async function MilestonesRoute({ source }: { source: PortalSource }) {
  const request = await readPortal(source);
  const { org } = request;
  const seed = org ? await seedOf(readMilestones(org._id)) : null;
  return (
    <>
      {org ? (
        <JsonLd
          data={breadcrumbJsonLd(source, [
            { name: org.name, path: "" },
            ROADMAP,
            MILESTONES,
          ])}
        />
      ) : null}
      <MilestonesPage request={request} seed={seed} />
    </>
  );
}
