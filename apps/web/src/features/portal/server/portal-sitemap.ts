import { api } from "@reflet/backend/convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import type { MetadataRoute } from "next";
import { portalLinks } from "@/features/portal/lib/portal-links";
import { BASE_URL } from "@/lib/seo-config";

type Entry = MetadataRoute.Sitemap[number];

const entry = (
  href: string,
  updatedAt: number,
  { changeFrequency, priority }: Pick<Entry, "changeFrequency" | "priority">
): Entry => ({
  changeFrequency,
  lastModified: new Date(updatedAt),
  priority,
  url: `${BASE_URL}${href}`,
});

/**
 * Every public portal, its ideas and its releases. Empty when the backend
 * cannot be reached, so the rest of the sitemap still goes out.
 */
export const portalSitemap = async (): Promise<MetadataRoute.Sitemap> => {
  try {
    const [workspaces, ideas, releases] = await Promise.all([
      fetchQuery(api.sitemap_public.getPublicOrgSlugs, {}),
      fetchQuery(api.sitemap_public.getPublicFeedbackForSitemap, {}),
      fetchQuery(api.sitemap_public.getPublicReleasesForSitemap, {}),
    ]);
    return [
      ...workspaces.flatMap(({ hasStatusPage, slug, updatedAt }) => {
        const links = portalLinks(`/${slug}`);
        return [
          entry(links.home, updatedAt, {
            changeFrequency: "daily",
            priority: 0.7,
          }),
          ...[
            links.roadmap,
            links.changelog,
            ...(hasStatusPage ? [links.status] : []),
          ].map((href) =>
            entry(href, updatedAt, { changeFrequency: "weekly", priority: 0.6 })
          ),
        ];
      }),
      ...ideas.map(({ feedbackId, orgSlug, updatedAt }) =>
        entry(portalLinks(`/${orgSlug}`).idea(feedbackId), updatedAt, {
          changeFrequency: "weekly",
          priority: 0.5,
        })
      ),
      ...releases.map(({ orgSlug, releaseId, updatedAt }) =>
        entry(portalLinks(`/${orgSlug}`).release(releaseId), updatedAt, {
          changeFrequency: "monthly",
          priority: 0.5,
        })
      ),
    ];
  } catch {
    return [];
  }
};
