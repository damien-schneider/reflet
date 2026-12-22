"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { Audience } from "@/features/status/lib/health/audience-words";
import type { HealthScope } from "@/features/status/lib/health/health-types";

const NOBODY = { count: 0, isCapped: false };

/** Who hears about a notice: followers by email, the team in its channels. */
export function useAudience(
  { isPublic, organizationId }: HealthScope,
  touchesPublicService: boolean
): Audience {
  const channels = useQuery(api.status.alertChannels.listAlertChannels, {
    organizationId,
  });
  const followers = useQuery(
    api.status.subscriptions.getConfirmedSubscriberCount,
    { organizationId }
  );
  return {
    channels: channels ?? [],
    followers: followers ?? NOBODY,
    isPublicNotice: isPublic && touchesPublicService,
  };
}
