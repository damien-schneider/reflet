import type { PortalRequest } from "@/features/portal/lib/portal-request";
import { basePathOf } from "@/features/portal/lib/portal-request";
import { BASE_URL } from "@/lib/seo-config";

/** The full address of a page, on the host it is read from. */
export const portalUrl = (
  source: PortalRequest["source"],
  path = ""
): string =>
  "domain" in source
    ? `https://${source.domain}${path}`
    : `${BASE_URL}${basePathOf(source)}${path}`;

interface Crumb {
  name: string;
  path: string;
}

/** The way back up from a page, as search results show it. */
export const breadcrumbJsonLd = (
  source: PortalRequest["source"],
  crumbs: readonly Crumb[]
) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: crumbs.map(({ name, path }, index) => ({
    "@type": "ListItem",
    item: portalUrl(source, path),
    name,
    position: index + 1,
  })),
});

export const portalJsonLd = (
  source: PortalRequest["source"],
  { headline, name }: { headline: string; name: string }
) => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  about: { "@type": "Organization", name },
  description: headline,
  name,
  url: portalUrl(source),
});

export interface IdeaFacts {
  authorName: string | null;
  commentCount: number;
  createdAt: number;
  id: string;
  text: string;
  title: string;
  votes: number;
}

const counter = (type: string, count: number) => ({
  "@type": "InteractionCounter",
  interactionType: `https://schema.org/${type}`,
  userInteractionCount: count,
});

export const ideaJsonLd = (
  source: PortalRequest["source"],
  idea: IdeaFacts
) => ({
  "@context": "https://schema.org",
  "@type": "DiscussionForumPosting",
  author: { "@type": "Person", name: idea.authorName ?? "Someone" },
  commentCount: idea.commentCount,
  datePublished: new Date(idea.createdAt).toISOString(),
  headline: idea.title,
  interactionStatistic: [
    counter("LikeAction", Math.max(0, idea.votes)),
    counter("CommentAction", idea.commentCount),
  ],
  text: idea.text || idea.title,
  url: portalUrl(source, `/feedback/${idea.id}`),
});

export interface ReleaseFacts {
  id: string;
  organizationName: string;
  publishedAt: number;
  title: string;
}

export const releaseJsonLd = (
  source: PortalRequest["source"],
  release: ReleaseFacts
) => ({
  "@context": "https://schema.org",
  "@type": "Article",
  author: { "@type": "Organization", name: release.organizationName },
  datePublished: new Date(release.publishedAt).toISOString(),
  headline: release.title,
  publisher: { "@type": "Organization", name: release.organizationName },
  url: portalUrl(source, `/changelog/${release.id}`),
});
