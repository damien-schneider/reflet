import type { PortalSource } from "@/features/portal/lib/portal-request";
import { portalMetadata } from "@/features/portal/server/portal-metadata";

export const ROADMAP = { name: "Roadmap", path: "/roadmap" };
export const MILESTONES = { name: "Milestones", path: "/roadmap/milestones" };

export const roadmapMetadata = (source: PortalSource) =>
  portalMetadata(source, {
    description: (name) =>
      `What ${name} is building next, what is in progress and what just shipped. Vote for the ideas you want.`,
    path: ROADMAP.path,
    title: (name) => `Roadmap – ${name}`,
  });

export const milestonesMetadata = (source: PortalSource) =>
  portalMetadata(source, {
    description: (name) =>
      `The milestones of ${name}: what ships together, when it is planned and how far it is.`,
    path: MILESTONES.path,
    title: (name) => `Milestones – ${name}`,
  });
