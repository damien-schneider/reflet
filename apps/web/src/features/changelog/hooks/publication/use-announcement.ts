"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import type { Announcement } from "@reflet/backend/convex/changelog/tableFields";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useQuery } from "convex/react";
import { useState } from "react";
import type { Publication } from "@/features/changelog/hooks/publication/use-publication";
import { usualAnnouncement } from "@/features/changelog/lib/editor/announcement";

interface UseAnnouncementOptions {
  changeAnnouncement: Publication["changeAnnouncement"];
  org: MemberOrganization;
  release: Doc<"releases"> | undefined;
}

/** The switches of "When you publish", and the day it happens. */
export function useAnnouncement({
  changeAnnouncement,
  org,
  release,
}: UseAnnouncementOptions) {
  const stages = useQuery(api.organizations.statuses.list, {
    organizationId: org._id,
  });
  const connection = useQuery(api.integrations.github.queries.getConnection, {
    organizationId: org._id,
  });
  const [choice, setChoice] = useState<Partial<Announcement>>({});
  const [plannedAt, setPlannedAt] = useState<number | null>(null);
  const scheduledAt = release?.scheduledPublishAt;
  const repository = release?.syncedFromGithub
    ? undefined
    : connection?.repositoryFullName;

  const usual = usualAnnouncement({
    pushToGithub: org.changelogSettings?.pushToGithubOnPublish === true,
    stages: stages ?? [],
  });
  const chosen = { ...usual, ...release?.announcement, ...choice };
  const announcement: Announcement = {
    ...chosen,
    pushToGithub: chosen.pushToGithub && repository !== undefined,
  };

  /** A scheduled release keeps every choice at once, a draft on publish. */
  const change = async (next: Partial<Announcement>) => {
    setChoice((current) => ({ ...current, ...next }));
    if (scheduledAt !== undefined) {
      await changeAnnouncement(scheduledAt, { ...announcement, ...next });
      setChoice({});
    }
  };

  return {
    announcement,
    change,
    isReady: stages !== undefined && connection !== undefined,
    /** When it goes out: the schedule, or the day picked for it. */
    publishAt: scheduledAt ?? plannedAt,
    repository,
    setPlannedAt,
    stages: stages ?? [],
  };
}

export type AnnouncementChoice = ReturnType<typeof useAnnouncement>;
