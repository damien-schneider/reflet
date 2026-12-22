import { api } from "@reflet/backend/convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import type { MetadataRoute } from "next";

import { DOCS_PAGES } from "@/components/docs/catalogue/navigation";
import { getAllBlogPosts } from "@/lib/blog";
import { BASE_URL } from "@/lib/seo-config";

export const revalidate = 86_400;

type Frequency = NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;

/** Path, how often it changes, and how much it matters. */
const STATIC_PAGES: readonly (readonly [string, Frequency, number])[] = [
  ["", "weekly", 1],
  ["/features", "monthly", 0.9],
  ["/pricing", "monthly", 0.9],
  ["/blog", "daily", 0.9],
  ["/integrations", "monthly", 0.8],
  ["/security", "monthly", 0.6],
  ["/terms", "yearly", 0.3],
  ["/privacy", "yearly", 0.3],
  ["/cookies", "yearly", 0.3],
];

const postPriority = (category: string): number =>
  category === "comparison" ? 0.85 : 0.8;

async function blogPages(): Promise<MetadataRoute.Sitemap> {
  const posts = await getAllBlogPosts();
  return posts.map(({ meta, slug }) => ({
    changeFrequency: "monthly",
    lastModified: new Date(meta.date),
    priority: postPriority(meta.category),
    url: `${BASE_URL}/blog/${slug}`,
  }));
}

/** Portals and their requests. Empty when the backend cannot be reached. */
async function portalPages(): Promise<MetadataRoute.Sitemap> {
  try {
    const [workspaces, requests] = await Promise.all([
      fetchQuery(api.sitemap_public.getPublicOrgSlugs, {}),
      fetchQuery(api.sitemap_public.getPublicFeedbackForSitemap, {}),
    ]);
    return [
      ...workspaces.flatMap(({ slug, updatedAt }): MetadataRoute.Sitemap => {
        const lastModified = new Date(updatedAt);
        return [
          {
            changeFrequency: "daily",
            lastModified,
            priority: 0.7,
            url: `${BASE_URL}/${slug}`,
          },
          {
            changeFrequency: "weekly",
            lastModified,
            priority: 0.6,
            url: `${BASE_URL}/${slug}/changelog`,
          },
        ];
      }),
      ...requests.map(
        ({ feedbackId, orgSlug, updatedAt }) =>
          ({
            changeFrequency: "weekly",
            lastModified: new Date(updatedAt),
            priority: 0.5,
            url: `${BASE_URL}/${orgSlug}/feedback/${feedbackId}`,
          }) as const
      ),
    ];
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();
  const [posts, portals] = await Promise.all([blogPages(), portalPages()]);

  return [
    ...STATIC_PAGES.map(([path, changeFrequency, priority]) => ({
      changeFrequency,
      lastModified,
      priority,
      url: `${BASE_URL}${path}`,
    })),
    ...DOCS_PAGES.map(({ href }) => ({
      changeFrequency: "weekly" as const,
      lastModified,
      priority: 0.7,
      url: `${BASE_URL}${href}`,
    })),
    ...posts,
    ...portals,
  ];
}
