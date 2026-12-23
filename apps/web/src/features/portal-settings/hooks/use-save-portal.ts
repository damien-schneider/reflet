"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type { PortalValues } from "@/features/portal-settings/lib/portal-values";
import { useProjectContext } from "@/features/project/components/project-context";

const isDefined = (value: unknown) => value !== undefined;

/** The logo, the color and the badge are the workspace's, the rest is the portal's. */
export function useSavePortal() {
  const { organizationId } = useProjectContext();
  const updateWorkspace = useMutation(api.organizations.mutations.update);
  const updatePortal = useMutation(api.organizations.portal_settings.update);

  return async (changes: Partial<PortalValues>) => {
    const { corners, cover, font, headline, spacing } = changes;
    const brand = {
      hideBranding: changes.hideBadge,
      logo: changes.logo,
      primaryColor: changes.buttonColor,
    };
    const look = {
      corners,
      cover,
      coverStorageId: changes.coverStorageId ?? undefined,
      font,
      headline,
      spacing,
    };
    if (Object.values(look).some(isDefined)) {
      await updatePortal({ ...look, organizationId });
    }
    if (Object.values(brand).some(isDefined)) {
      await updateWorkspace({ ...brand, id: organizationId });
    }
  };
}
