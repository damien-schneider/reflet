import type { PortalSource } from "@/features/portal/lib/portal-request";
import { portalMetadata } from "@/features/portal/server/portal-metadata";
import { shippedOn } from "@/features/portal/server/read-shipped";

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
