import { portalUrl } from "@/features/portal/lib/portal-json-ld";
import type { PortalSource } from "@/features/portal/lib/portal-request";
import { shippedOn } from "@/features/portal/server/read-shipped";
import { ShippedPage } from "@/features/portal/shipped/shipped-page";

export async function ShippedRoute({
  id,
  source,
}: {
  id: string;
  source: PortalSource;
}) {
  const { request, shipped } = await shippedOn(source, id);
  return (
    <ShippedPage
      address={portalUrl(source, `/shipped/${encodeURIComponent(id)}`)}
      id={id}
      request={request}
      seed={shipped}
    />
  );
}
