import { releaseExcerpt } from "@reflet/backend/convex/changelog/release_text";
import type { PortalSource } from "@/features/portal/lib/portal-request";
import { releaseFeedUrl } from "@/features/portal/lib/release-feed";
import { portalMetadata } from "@/features/portal/server/portal-metadata";
import { readPortal } from "@/features/portal/server/read-portal";
import { releaseOn } from "@/features/portal/server/read-release";

export const CHANGELOG = { name: "Changelog", path: "/changelog" };
const MAX_DESCRIPTION = 160;

export const changelogMetadata = async (source: PortalSource) => {
  const { org } = await readPortal(source);
  return await portalMetadata(source, {
    description: (name) =>
      `New features, improvements and fixes in ${name}, newest first.`,
    feed: org ? releaseFeedUrl(org.slug) : undefined,
    path: CHANGELOG.path,
    title: (name) => `Changelog – ${name}`,
  });
};

export const releaseMetadata = async (source: PortalSource, name: string) => {
  const { release } = await releaseOn(source, name);
  return await portalMetadata(source, {
    description: (org) =>
      release?.description
        ? releaseExcerpt(release.description, MAX_DESCRIPTION)
        : `What changed in ${org}, and why.`,
    noIndex: release === null,
    path: `${CHANGELOG.path}/${encodeURIComponent(release?.id ?? name)}`,
    title: (org) =>
      release ? `${release.title} – ${org}` : `Changelog – ${org}`,
  });
};
