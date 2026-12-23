import { api } from "@reflet/backend/convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import { cache } from "react";
import type { PortalSource } from "@/features/portal/lib/portal-request";
import { readPortal, seedOf } from "@/features/portal/server/read-portal";

/** Read once per request, as a visitor: metadata and page share it. */
const readShipped = cache((id: string) =>
  seedOf(fetchQuery(api.feedback.queries.getShippedMeta, { id }))
);

/** The shipped idea, when it belongs to the portal it is opened on. */
export const shippedOn = async (source: PortalSource, id: string) => {
  const [request, shipped] = await Promise.all([
    readPortal(source),
    readShipped(id),
  ]);
  const isOurs = shipped !== null && shipped.orgSlug === request.org?.slug;
  return { request, shipped: isOurs ? shipped : null };
};
