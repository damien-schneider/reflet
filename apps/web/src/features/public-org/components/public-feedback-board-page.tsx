"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import type { BoardView } from "@/features/feedback/components/board-view-toggle";
import { FeedbackBoard } from "@/features/feedback/components/feedback-board";
import { LoadingState } from "@/features/feedback/components/feedback-board/board-states";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/branding";

interface BoardOrganization {
  _id: Id<"organizations">;
  feedbackSettings?: { defaultView?: "roadmap" | "feed" };
  isPublic: boolean;
  primaryColor?: string;
  slug: string;
}

/**
 * The public feedback board of an organization, shared by its Reflet URL and
 * its custom domain. `view` pins the initial view (the /roadmap page);
 * otherwise the organization's default view applies. A null organization
 * renders nothing: the surrounding layout shows the not-found state.
 */
export function PublicFeedbackBoardPage({
  org,
  view,
}: {
  org: BoardOrganization | null | undefined;
  view?: BoardView;
}) {
  const membership = useQuery(
    api.organizations.members.getMembership,
    org ? { organizationId: org._id } : "skip"
  );
  const defaultView = view ?? org?.feedbackSettings?.defaultView ?? "feed";

  if (org === undefined || (org && membership === undefined)) {
    return <LoadingState view={defaultView} />;
  }
  if (!org) {
    return null;
  }

  return (
    <FeedbackBoard
      defaultView={defaultView}
      isAdmin={membership?.role === "admin" || membership?.role === "owner"}
      isMember={Boolean(membership)}
      isPublic={org.isPublic}
      organizationId={org._id}
      orgSlug={org.slug}
      primaryColor={org.primaryColor ?? DEFAULT_PRIMARY_COLOR}
    />
  );
}
