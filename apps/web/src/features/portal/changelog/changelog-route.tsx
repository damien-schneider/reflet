import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { releaseExcerpt } from "@reflet/backend/convex/changelog/release_text";
import { fetchQuery } from "convex/nextjs";
import { cache } from "react";
import { JsonLd } from "@/components/json-ld";
import { ChangelogPage } from "@/features/portal/changelog/changelog-page";
import type { ReleaseDetail } from "@/features/portal/changelog/release-page";
import { ReleasePage } from "@/features/portal/changelog/release-page";
import {
  breadcrumbJsonLd,
  releaseJsonLd,
} from "@/features/portal/lib/portal-json-ld";
import type { PortalSource } from "@/features/portal/lib/portal-request";
import { releaseFeedUrl } from "@/features/portal/lib/release-feed";
import { portalMetadata } from "@/features/portal/server/portal-metadata";
import { readPortal, seedOf } from "@/features/portal/server/read-portal";

const CHANGELOG = { name: "Changelog", path: "/changelog" };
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

export async function ChangelogRoute({ source }: { source: PortalSource }) {
  const request = await readPortal(source);
  const { org } = request;
  const seed = org
    ? await seedOf(
        fetchQuery(api.changelog.queries.listPublished, {
          organizationId: org._id,
          publicOnly: true,
        })
      )
    : null;
  return (
    <>
      {org ? (
        <JsonLd
          data={breadcrumbJsonLd(source, [
            { name: org.name, path: "" },
            CHANGELOG,
          ])}
        />
      ) : null}
      <ChangelogPage request={request} seed={seed} />
    </>
  );
}

/** Read once per request, as a visitor: metadata and page share it. */
const readRelease = cache(
  async (
    organizationId: Id<"organizations">,
    release: string
  ): Promise<ReleaseDetail | null> =>
    await seedOf(
      fetchQuery(api.changelog.releases.permalink.getPublished, {
        organizationId,
        release,
      })
    )
);

const releaseOn = async (source: PortalSource, name: string) => {
  const request = await readPortal(source);
  const release = request.org ? await readRelease(request.org._id, name) : null;
  return { release, request };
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

export async function ReleaseRoute({
  name,
  source,
}: {
  name: string;
  source: PortalSource;
}) {
  const { release, request } = await releaseOn(source, name);
  const { org } = request;
  return (
    <>
      {org && release ? (
        <>
          <JsonLd
            data={releaseJsonLd(source, {
              id: release.id,
              organizationName: org.name,
              publishedAt: release.publishedAt,
              title: release.title,
            })}
          />
          <JsonLd
            data={breadcrumbJsonLd(source, [
              { name: org.name, path: "" },
              CHANGELOG,
              {
                name: release.title,
                path: `${CHANGELOG.path}/${release.id}`,
              },
            ])}
          />
        </>
      ) : null}
      <ReleasePage name={name} request={request} seed={release} />
    </>
  );
}
