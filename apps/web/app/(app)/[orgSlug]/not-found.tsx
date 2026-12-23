"use client";

import { useParams } from "next/navigation";
import { portalLinks } from "@/features/portal/lib/portal-links";
import { basePathOf } from "@/features/portal/lib/portal-request";
import { PortalPageMissing } from "@/features/portal/shell/portal-states";

export default function PortalPageNotFound() {
  const { orgSlug } = useParams<{ orgSlug: string }>();
  const { home } = portalLinks(basePathOf({ slug: orgSlug }));
  return <PortalPageMissing home={home} />;
}
