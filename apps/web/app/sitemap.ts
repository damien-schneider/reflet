import type { MetadataRoute } from "next";

import { DOCS_PAGES } from "@/components/docs/catalogue/navigation";
import { portalSitemap } from "@/features/portal/server/portal-sitemap";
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
    lastModified: new Date(meta.updated ?? meta.date),
    priority: postPriority(meta.category),
    url: `${BASE_URL}/blog/${slug}`,
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();
  const [posts, portals] = await Promise.all([blogPages(), portalSitemap()]);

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
