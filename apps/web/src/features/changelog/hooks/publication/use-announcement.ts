"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Announcement } from "@reflet/backend/convex/changelog/tableFields";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import type { ReleaseTextState } from "@/features/changelog/hooks/editor/use-release-text";
import { usualAnnouncement } from "@/features/changelog/lib/editor/announcement";
import { convexErrorMessage } from "@/lib/convex-error-message";

/**
 * What somebody chose on this page. It shows until the server has it, and the
 * first save takes it along.
 */
export function useChosenAnnouncement(org: MemberOrganization) {
  const [picked, setChosen] = useState<Announcement>();
  const stages = useQuery(api.organizations.statuses.list, {
    organizationId: org._id,
  });
  const usual = usualAnnouncement({
    pushToGithub: org.changelogSettings?.pushToGithubOnPublish === true,
    stages: stages ?? [],
  });
  // A teammate can delete the stage meanwhile. The server would refuse it.
  const isStageGone =
    stages !== undefined &&
    picked !== undefined &&
    picked.moveRequestsTo !== null &&
    !stages.some(({ _id }) => _id === picked.moveRequestsTo);
  return {
    chosen: isStageGone
      ? { ...picked, moveRequestsTo: usual.moveRequestsTo }
      : picked,
    setChosen,
    stages,
    usual,
  };
}

interface UseAnnouncementOptions
  extends ReturnType<typeof useChosenAnnouncement> {
  org: MemberOrganization;
  text: Pick<ReleaseTextState, "release" | "releaseId" | "whenCreated">;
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
  chosen,
  org,
  setChosen,
  stages,
  text,
  usual,
}: UseAnnouncementOptions) {
  const { release, releaseId, whenCreated } = text;
  const chooseAnnouncement = useChooseAnnouncement();
  const connection = useQuery(api.integrations.github.queries.getConnection, {
    organizationId: org._id,
  });
  const repository = release?.syncedFromGithub
    ? undefined
    : connection?.repositoryFullName;

  const current = release?.announcement ?? chosen ?? usual;
  const announcement: Announcement = {
    ...current,
    pushToGithub: current.pushToGithub && repository !== undefined,
  };

  const change = async (next: Partial<Announcement>) => {
    const wanted = { ...announcement, ...next };
    setChosen(wanted);
    // Without a release yet, the first save takes the choice along.
    const id = releaseId ?? (await whenCreated());
    if (!id) {
      return;
    }
    try {
      await chooseAnnouncement({ announcement: wanted, id });
    } catch (error) {
      setChosen(undefined);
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
