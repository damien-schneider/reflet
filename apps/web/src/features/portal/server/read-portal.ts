import { api } from "@reflet/backend/convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import { headers } from "next/headers";
import { cache } from "react";
import type {
  PortalRequest,
  PortalSource,
} from "@/features/portal/lib/portal-request";

const bySlug = cache((slug: string) =>
  fetchQuery(api.organizations.queries.getBySlug, { slug }).catch(() => null)
);

const byDomain = cache((domain: string) =>
  fetchQuery(api.domains.queries.getByCustomDomain, { domain }).catch(
    () => null
  )
);

/** Read as a visitor, so a private portal stays unknown to the page source. */
export const readPortal = async (
  source: PortalSource
): Promise<PortalRequest> => ({
  org: await ("slug" in source ? bySlug(source.slug) : byDomain(source.domain)),
  source,
});

export const readDomainSource = async (): Promise<PortalSource> => {
  const host = (await headers()).get("host") ?? "";
  return { domain: host.split(":")[0]?.toLowerCase() ?? "" };
};

/** The first content of a page. Without it the page asks from the browser. */
export const seedOf = <Data>(read: Promise<Data>): Promise<Data | null> =>
  read.catch(() => null);
