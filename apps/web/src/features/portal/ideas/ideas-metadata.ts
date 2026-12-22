import type { PortalSource } from "@/features/portal/lib/portal-request";
import { portalMetadata } from "@/features/portal/server/portal-metadata";

export const ideasMetadata = (source: PortalSource) =>
  portalMetadata(source, {
    description: (name) =>
      `Share an idea for ${name}, vote for the ones you want and see what gets built.`,
    title: (name) => `Ideas and feedback for ${name}`,
  });
