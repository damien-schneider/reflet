"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import type { Audience } from "@/features/changelog/lib/editor/announcement";
import { subscribersOnly } from "@/features/changelog/lib/editor/announcement";

/**
 * Who hears about a release. One without an id has no requests yet, so it
 * reaches the subscribers and nobody else.
 */
export function useReach(
  organizationId: Id<"organizations">,
  releaseId: Id<"releases"> | null
): Audience | undefined {
  const audience = useQuery(
    api.changelog.announcements.queries.getAudience,
    releaseId ? { releaseId } : "skip"
  );
  const subscribers = useQuery(
    api.changelog.subscriptions.getAnnouncementAudience,
    { organizationId }
  );
  return audience ?? (subscribers ? subscribersOnly(subscribers) : undefined);
}
