"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import {
  ArrowSquareOut,
  CalendarX,
  CloudSlash,
  DotsThree,
  PencilSimple,
  Trash,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useState } from "react";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import type { ReleaseActions } from "@/features/changelog/hooks/releases/use-release-actions";
import type { ReleaseRow } from "@/features/changelog/lib/releases/release-copy";
import { releaseName } from "@/features/changelog/lib/releases/release-copy";
import {
  editReleaseHref,
  publicReleaseHref,
} from "@/features/changelog/lib/releases/release-links";

interface ReleaseMenuProps {
  /** Members only read, so all they get is the public page. */
  actions: ReleaseActions | null;
  orgSlug: string;
  release: ReleaseRow;
}

function StateItem({
  actions,
  release,
}: {
  actions: ReleaseActions;
  release: ReleaseRow;
}) {
  if (release.publishedAt !== undefined) {
    return (
      <DropdownMenuItem onClick={() => actions.unpublish(release)}>
        <CloudSlash aria-hidden="true" />
        Take offline
      </DropdownMenuItem>
    );
  }
  return release.scheduledPublishAt === undefined ? null : (
    <DropdownMenuItem onClick={() => actions.cancelSchedule(release)}>
      <CalendarX aria-hidden="true" />
      Cancel the schedule
    </DropdownMenuItem>
  );
}

export function ReleaseMenu({ actions, orgSlug, release }: ReleaseMenuProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const isPublished = release.publishedAt !== undefined;
  const name = releaseName(release.title);
  if (!(actions || isPublished)) {
    return null;
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              aria-label={`More for ${name}`}
              iconOnly
              size="xs"
              variant="ghost"
            >
              <DotsThree aria-hidden="true" weight="bold" />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          {actions ? (
            <DropdownMenuItem
              render={<Link href={editReleaseHref(orgSlug, release.id)} />}
            >
              <PencilSimple aria-hidden="true" />
              Edit
            </DropdownMenuItem>
          ) : null}
          {isPublished ? (
            <DropdownMenuItem
              render={
                <Link
                  href={publicReleaseHref(orgSlug, release.id)}
                  target="_blank"
                />
              }
            >
              <ArrowSquareOut aria-hidden="true" />
              Open the public page
            </DropdownMenuItem>
          ) : null}
          {actions ? (
            <>
              <StateItem actions={actions} release={release} />
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setIsDeleting(true)}
                tone="danger"
              >
                <Trash aria-hidden="true" />
                Delete…
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      {actions ? (
        <DestructiveConfirmDialog
          confirmLabel="Delete release"
          description="Its text is gone for good. The requests it was written for stay."
          onConfirm={() => actions.remove(release)}
          onOpenChange={setIsDeleting}
          open={isDeleting}
          title={`Delete ${name}?`}
        />
      ) : null}
    </>
  );
}
