import { api } from "@reflet/backend/convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import { JsonLd } from "@/components/json-ld";
import { CHANGELOG } from "@/features/portal/changelog/changelog-metadata";
import { ChangelogPage } from "@/features/portal/changelog/changelog-page";
import { ReleasePage } from "@/features/portal/changelog/release-page";
import {
  breadcrumbJsonLd,
  releaseJsonLd,
} from "@/features/portal/lib/portal-json-ld";
import type { PortalSource } from "@/features/portal/lib/portal-request";
import { readPortal, seedOf } from "@/features/portal/server/read-portal";
import { releaseOn } from "@/features/portal/server/read-release";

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
