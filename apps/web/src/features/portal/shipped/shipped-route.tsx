import { api } from "@reflet/backend/convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import { cache } from "react";
import { portalUrl } from "@/features/portal/lib/portal-json-ld";
import type { PortalSource } from "@/features/portal/lib/portal-request";
import { portalMetadata } from "@/features/portal/server/portal-metadata";
import { readPortal, seedOf } from "@/features/portal/server/read-portal";
import { ShippedPage } from "@/features/portal/shipped/shipped-page";

const readShipped = cache((id: string) =>
  seedOf(fetchQuery(api.feedback.queries.getShippedMeta, { id }))
);

const shippedOn = async (source: PortalSource, id: string) => {
  const [request, shipped] = await Promise.all([
    readPortal(source),
    readShipped(id),
  ]);
  const isOurs = shipped !== null && shipped.orgSlug === request.org?.slug;
  return { request, shipped: isOurs ? shipped : null };
};

export const shippedMetadata = async (source: PortalSource, id: string) => {
  const { shipped } = await shippedOn(source, id);
  const image = new URLSearchParams(
    shipped
      ? {
          feedback: shipped.title,
          org: shipped.orgName,
          ...(shipped.releaseTitle ? { release: shipped.releaseTitle } : {}),
        }
      : {}
  );
  return await portalMetadata(source, {
    description: (name) =>
      shipped
        ? `You asked, ${name} shipped it${shipped.releaseTitle ? ` in ${shipped.releaseTitle}` : ""}.`
        : `What ${name} shipped because people asked for it.`,
    noIndex: shipped === null,
    ogImage: shipped ? `/api/og/shipped?${image}` : undefined,
    path: `/shipped/${encodeURIComponent(id)}`,
    title: (name) =>
      shipped ? `Shipped: ${shipped.title} – ${name}` : `Shipped – ${name}`,
  });
};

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
