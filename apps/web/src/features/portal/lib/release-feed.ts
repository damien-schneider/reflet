import { env } from "@reflet/env/web";

/** The feed of a public workspace's releases. */
export const releaseFeedUrl = (slug: string): string =>
  `${env.NEXT_PUBLIC_CONVEX_SITE_URL}/rss/${encodeURIComponent(slug)}`;
