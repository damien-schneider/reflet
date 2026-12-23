"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Doc, Id } from "@reflet/backend/convex/_generated/dataModel";
import type { Announcement } from "@reflet/backend/convex/changelog/tableFields";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { usualAnnouncement } from "@/features/changelog/lib/editor/announcement";
import { convexErrorMessage } from "@/lib/convex-error-message";

interface UseAnnouncementOptions {
  org: MemberOrganization;
  release: Doc<"releases"> | undefined;
  releaseId: Id<"releases"> | null;
}

/** The switch moves at once, and goes back when the server refuses. */
function useChooseAnnouncement() {
  return useMutation(
    api.changelog.scheduling.chooseAnnouncement
  ).withOptimisticUpdate((store, { announcement, id }) => {
    const release = store.getQuery(api.changelog.queries.get, { id });
    if (release) {
      store.setQuery(
        api.changelog.queries.get,
        { id },
        { ...release, announcement }
      );
    }
  });
}

/** The switches of "When you publish". */
export function useAnnouncement({
  org,
  release,
  releaseId,
}: UseAnnouncementOptions) {
  const chooseAnnouncement = useChooseAnnouncement();
  const stages = useQuery(api.organizations.statuses.list, {
    organizationId: org._id,
  });
  const connection = useQuery(api.integrations.github.queries.getConnection, {
    organizationId: org._id,
  });
  /** Only for a release that is not stored yet: from then on the server has it. */
  const [choice, setChoice] = useState<Partial<Announcement>>({});
  const repository = release?.syncedFromGithub
    ? undefined
    : connection?.repositoryFullName;

  const usual = usualAnnouncement({
    pushToGithub: org.changelogSettings?.pushToGithubOnPublish === true,
    stages: stages ?? [],
  });
  const chosen = release?.announcement ?? { ...usual, ...choice };
  const announcement: Announcement = {
    ...chosen,
    pushToGithub: chosen.pushToGithub && repository !== undefined,
  };

  const change = async (next: Partial<Announcement>) => {
    if (!releaseId) {
      setChoice((current) => ({ ...current, ...next }));
      return;
    }
    try {
      await chooseAnnouncement({
        announcement: { ...announcement, ...next },
        id: releaseId,
      });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t save that choice. Try again.")
      );
    }
  };

  return {
    announcement,
    change,
    isReady: stages !== undefined && connection !== undefined,
    repository,
    stages: stages ?? [],
  };
}
