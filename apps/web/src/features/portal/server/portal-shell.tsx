import { api } from "@reflet/backend/convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import { JsonLd } from "@/components/json-ld";
import { portalJsonLd } from "@/features/portal/lib/portal-json-ld";
import type { PortalSource } from "@/features/portal/lib/portal-request";
import { readPortal, seedOf } from "@/features/portal/server/read-portal";
import { PortalLayout } from "@/features/portal/shell/portal-layout";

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
        request={request}
      >
        {children}
      </PortalLayout>
    </>
  );
}
