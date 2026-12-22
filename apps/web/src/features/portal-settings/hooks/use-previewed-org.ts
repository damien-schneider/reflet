"use client";

import type { PublicOrganization } from "@reflet/backend/convex/organizations/queries";
import { usePreviewDraft } from "@/components/preview/preview-bridge";

/**
 * The workspace as visitors see it or, inside the preview of the Portal
 * settings, as it would look once saved. Read the look of a portal through
 * this, or the preview shows what is saved.
 */
export function usePreviewedOrg<
  Org extends PublicOrganization | null | undefined,
>(org: Org): Org {
  const draft = usePreviewDraft("portal");
  return org && draft ? { ...org, ...draft } : org;
}
