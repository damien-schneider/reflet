import type { PublicOrganization } from "@reflet/backend/convex/organizations/queries";
import type { PortalLinks } from "@/features/portal/lib/portal-links";

/** How a visitor got here: under our address, or on the customer's domain. */
export type PortalSource = { domain: string } | { slug: string };

/** What the server already knows. `org` is null when visitors may not see it. */
export interface PortalRequest {
  org: PublicOrganization | null;
  source: PortalSource;
}

/** A portal that may be shown. */
export interface Portal {
  basePath: string;
  links: PortalLinks;
  org: PublicOrganization;
}

export const basePathOf = (source: PortalSource): string =>
  "slug" in source ? `/${source.slug}` : "";
