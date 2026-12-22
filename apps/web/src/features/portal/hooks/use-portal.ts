"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { PublicOrganization } from "@reflet/backend/convex/organizations/queries";
import { useQuery } from "convex/react";
import { portalLinks } from "@/features/portal/lib/portal-links";
import type {
  Portal,
  PortalRequest,
} from "@/features/portal/lib/portal-request";
import { basePathOf } from "@/features/portal/lib/portal-request";
import { usePreviewedOrg } from "@/features/portal-settings/hooks/use-previewed-org";

export type PortalState =
  | { kind: "loading" }
  | { kind: "missing" }
  | { currentSlug: string; kind: "moved" }
  | { kind: "ready"; portal: Portal };

const useOrg = ({
  org,
  source,
}: PortalRequest): PublicOrganization | null | undefined => {
  const bySlug = useQuery(
    api.organizations.queries.getBySlug,
    "slug" in source ? { slug: source.slug } : "skip"
  );
  const byDomain = useQuery(
    api.domains.queries.getByCustomDomain,
    "domain" in source ? { domain: source.domain } : "skip"
  );
  const live = "slug" in source ? bySlug : byDomain;
  if (live !== undefined) {
    return live;
  }
  // The server reads as a visitor: a member of a private portal only turns up
  // in the live answer, so its "nothing here" is not an answer yet.
  return org ?? undefined;
};

/** The portal behind an address, from the server's answer until ours is in. */
export function usePortalState(request: PortalRequest): PortalState {
  const org = usePreviewedOrg(useOrg(request));
  const { source } = request;
  if (org === undefined) {
    return { kind: "loading" };
  }
  if (org === null) {
    return { kind: "missing" };
  }
  if ("slug" in source && org.slug !== source.slug) {
    return { currentSlug: org.slug, kind: "moved" };
  }
  const basePath = basePathOf(source);
  return {
    kind: "ready",
    portal: { basePath, links: portalLinks(basePath), org },
  };
}

/** For a page inside the shell, which already answers for a missing portal. */
export function usePortal(request: PortalRequest): Portal | null {
  const state = usePortalState(request);
  return state.kind === "ready" ? state.portal : null;
}
