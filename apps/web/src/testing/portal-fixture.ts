import type { PublicOrganization } from "@reflet/backend/convex/organizations/queries";
import { portalLinks } from "@/features/portal/lib/portal-links";
import type { Portal } from "@/features/portal/lib/portal-request";
import { basePathOf } from "@/features/portal/lib/portal-request";
import { aWorkspace } from "@/features/project/testing/workspace-fixture";

/** The portal of a public workspace, read under our own address. */
export const aPortal = (edits: Partial<PublicOrganization> = {}): Portal => {
  const org = aWorkspace(edits);
  const basePath = basePathOf({ slug: org.slug });
  return { basePath, links: portalLinks(basePath), org };
};
