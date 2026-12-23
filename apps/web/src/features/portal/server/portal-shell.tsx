import { api } from "@reflet/backend/convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import { JsonLd } from "@/components/json-ld";
import type { KnownPage } from "@/features/not-found/lib/closest-pages";
import { closestPages } from "@/features/not-found/lib/closest-pages";
import { MAIN_PAGES } from "@/features/not-found/lib/known-pages";
import { portalJsonLd } from "@/features/portal/lib/portal-json-ld";
import type { PortalSource } from "@/features/portal/lib/portal-request";
import { readPortal, seedOf } from "@/features/portal/server/read-portal";
import { PortalLayout } from "@/features/portal/shell/portal-layout";

/** "/pricng" is no workspace. It is probably a page of ours. */
const likelyPage = (source: PortalSource): KnownPage | null =>
  "slug" in source
    ? (closestPages(source.slug, MAIN_PAGES).at(0) ?? null)
    : null;

/** The frame of a portal, read on the server so its look is there at once. */
export async function PortalShell({
  children,
  source,
}: {
  children: React.ReactNode;
  source: PortalSource;
}) {
  const request = await readPortal(source);
  const { org } = request;
  const monitoring = org
    ? await seedOf(
        fetchQuery(api.status.monitors.getAggregateStatus, {
          organizationId: org._id,
        })
      )
    : null;
  return (
    <>
      {org ? (
        <JsonLd
          data={portalJsonLd(source, {
            headline: org.portal.headline,
            name: org.name,
          })}
        />
      ) : null}
      <PortalLayout
        hasStatusPage={
          monitoring !== null && monitoring.status !== "no_monitors"
        }
        likelyPage={org ? null : likelyPage(source)}
        request={request}
      >
        {children}
      </PortalLayout>
    </>
  );
}
