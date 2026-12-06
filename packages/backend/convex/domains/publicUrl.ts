import type { Doc } from "../_generated/dataModel";

type PublicSiteOrg = Pick<
  Doc<"organizations">,
  "customDomain" | "customDomainStatus" | "slug"
>;

/**
 * Where an organization's public pages live: its verified custom domain, or its
 * path on the Reflet site. Append `/status`, `/changelog`, `/feedback/<id>`…
 */
export const orgPublicBaseUrl = (org: PublicSiteOrg): string =>
  org.customDomain && org.customDomainStatus === "active"
    ? `https://${org.customDomain}`
    : `${process.env.SITE_URL ?? ""}/${org.slug}`;
