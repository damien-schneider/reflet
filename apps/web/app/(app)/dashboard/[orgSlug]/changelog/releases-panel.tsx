"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Plus } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { useState } from "react";
import { DeleteReleaseDialog } from "@/features/changelog/components/delete-release-dialog";
import { ReleaseListPublishDialog } from "@/features/changelog/components/release-list-publish-dialog";
import { ReleaseTimeline } from "@/features/changelog/components/release-timeline";
import { RetroactiveDraftsBar } from "@/features/changelog/components/retroactive-drafts-bar";
import { RetroactiveInlineFlow } from "@/features/changelog/components/retroactive-inline-flow";
import { useReleaseMutations } from "./use-release-mutations";

type Release = FunctionReturnType<typeof api.changelog.queries.list>[number];

export function ReleasesPanel({
  isAdmin,
  isGithubConnected,
  organizationId,
  orgSlug,
}: {
  isAdmin: boolean;
  isGithubConnected: boolean;
  organizationId: Id<"organizations">;
  orgSlug: string;
}) {
  const releases = useQuery(api.changelog.queries.list, { organizationId });
  const { deleteRelease, unpublishRelease } =
    useReleaseMutations(organizationId);
  const [deletingRelease, setDeletingRelease] = useState<Release | null>(null);
  const [publishingRelease, setPublishingRelease] = useState<Release | null>(
    null
  );

  const handleDeleteRelease = async () => {
    if (!deletingRelease) {
      return;
    }
    await deleteRelease({ id: deletingRelease._id });
    setDeletingRelease(null);
  };

  const handleUnpublish = async (id: Id<"releases">) => {
    try {
      await unpublishRelease({ id });
      toast.success("Release unpublished");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Couldn’t unpublish the release. Try again."
      );
    }
  };

  return (
    <>
      {isGithubConnected && (
        <RetroactiveInlineFlow organizationId={organizationId} />
      )}
      {releases && releases.length > 0 && (
        <RetroactiveDraftsBar orgSlug={orgSlug} releases={releases} />
      )}
      <ReleaseTimeline
        emptyAction={isAdmin ? <CreateReleaseButton orgSlug={orgSlug} /> : null}
        isAdmin={isAdmin}
        onDelete={setDeletingRelease}
        onPublish={(id) =>
          setPublishingRelease(
            releases?.find((release) => release._id === id) ?? null
          )
        }
        onUnpublish={handleUnpublish}
        orgSlug={orgSlug}
        releases={releases}
      />
      {deletingRelease && (
        <DeleteReleaseDialog
          onClose={() => setDeletingRelease(null)}
          onConfirm={handleDeleteRelease}
          open={Boolean(deletingRelease)}
          releaseTitle={deletingRelease.title}
        />
      )}
      {publishingRelease && (
        <ReleaseListPublishDialog
          onClose={() => setPublishingRelease(null)}
          organizationId={organizationId}
          orgSlug={orgSlug}
          release={publishingRelease}
        />
      )}
    </>
  );
}

function CreateReleaseButton({ orgSlug }: { orgSlug: string }) {
  return (
    <ButtonLink
      render={<Link href={`/dashboard/${orgSlug}/changelog/new`} />}
      tone="primary"
      variant="solid"
    >
      <Plus aria-hidden="true" className="size-4" />
      Create release
    </ButtonLink>
  );
}
