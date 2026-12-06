import { api } from "@reflet/backend/convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import { cache } from "react";

/**
 * The name visitors know the organization by, for page titles and structured
 * data. Private or unknown organizations keep the slug so no name leaks.
 */
export const fetchPublicOrgName = cache(async (orgSlug: string) => {
  const organization = await fetchQuery(api.organizations.queries.getBySlug, {
    slug: orgSlug,
  }).catch(() => null);
  return organization?.name ?? orgSlug;
});
