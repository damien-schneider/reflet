import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { internalQuery } from "../_generated/server";
import { orgPublicBaseUrl } from "../domains/publicUrl";
import { findOrganizationBySlug } from "../organizations/slug_history";
import { organizationTables } from "../organizations/tableFields";
import { storedRow } from "../shared/stored_row";
import { releaseExcerpt } from "./release_text";
import { publicReleaseUrl } from "./releases/public_url";
import { changelogTables } from "./tableFields";

const RSS_EXCERPT_LENGTH = 500;

/**
 * Get organization by slug (internal use only)
 */
export const getOrganizationBySlug = internalQuery({
  args: {
    slug: v.string(),
  },
  handler: async (ctx, args) => await findOrganizationBySlug(ctx, args.slug),
  returns: v.union(
    v.null(),
    storedRow("organizations", organizationTables.organizations)
  ),
});

export const getPublishedReleases = internalQuery({
  args: {
    limit: v.number(),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) =>
    await ctx.db
      .query("releases")
      .withIndex("by_published", (q) =>
        q.eq("organizationId", args.organizationId).gt("publishedAt", 0)
      )
      .order("desc")
      .take(args.limit),
  returns: v.array(storedRow("releases", changelogTables.releases)),
});

/**
 * Escape special XML characters
 */
function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Generate RSS XML feed
 */
export function generateRssFeed(
  org: Doc<"organizations">,
  releases: Doc<"releases">[],
  feedUrl: string
): string {
  const channelUrl = `${orgPublicBaseUrl(org)}/changelog`;

  const items = releases
    .map((release) => {
      const pubDate = release.publishedAt
        ? new Date(release.publishedAt).toUTCString()
        : new Date(release.createdAt).toUTCString();

      const description = release.description
        ? escapeXml(releaseExcerpt(release.description, RSS_EXCERPT_LENGTH))
        : "";

      const title = release.version
        ? `${escapeXml(release.title)} (${escapeXml(release.version)})`
        : escapeXml(release.title);

      return `    <item>
      <title>${title}</title>
      <link>${publicReleaseUrl(org, release._id)}</link>
      <guid isPermaLink="false">${release._id}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${description}</description>
    </item>`;
    })
    .join("\n");

  const firstRelease = releases[0];
  const lastBuildDate = firstRelease?.publishedAt
    ? new Date(firstRelease.publishedAt).toUTCString()
    : new Date().toUTCString();

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(org.name)} - Changelog</title>
    <link>${channelUrl}</link>
    <description>Latest updates and releases from ${escapeXml(org.name)}</description>
    <language>en</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${feedUrl}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>`;
}
