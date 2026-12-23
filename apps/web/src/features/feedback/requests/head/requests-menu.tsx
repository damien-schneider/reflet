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
  DotsThreeIcon,
  GitMergeIcon,
  GlobeSimpleIcon,
  SparkleIcon,
  TagIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useState } from "react";
import { SortDialog } from "@/features/feedback/sorting/sort-dialog";
import {
  compareHref,
  trashHref,
} from "@/features/feedback/workspace/request-links";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";
import { TagsDialog } from "@/features/tags/tags-dialog";

type OpenDialog = "sort" | "tags" | null;

/** Everything about the whole list that is not needed every day. */
export function RequestsMenu({ workspace }: { workspace: RequestWorkspace }) {
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const { id, isAdmin, isPublic, slug } = workspace;
  const closeDialog = () => setDialog(null);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              aria-label="More about requests"
              className="max-md:order-last"
              iconOnly
              variant="ghost"
            >
              <DotsThreeIcon aria-hidden="true" weight="bold" />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setDialog("tags")}>
            <TagIcon aria-hidden="true" />
            Tags
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link href={compareHref(slug)} />}>
            <GitMergeIcon aria-hidden="true" />
            Similar requests
          </DropdownMenuItem>
          {isAdmin ? (
            <DropdownMenuItem onClick={() => setDialog("sort")}>
              <SparkleIcon aria-hidden="true" />
              Sort with AI
            </DropdownMenuItem>
          ) : null}
          {isPublic ? (
            <DropdownMenuItem render={<Link href={`/${slug}`} />}>
              <GlobeSimpleIcon aria-hidden="true" />
              See your portal
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem render={<Link href={trashHref(slug)} />}>
            <TrashIcon aria-hidden="true" />
            Trash
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <TagsDialog
        onOpenChange={closeDialog}
        open={dialog === "tags"}
        workspace={workspace}
      />
      <SortDialog
        onOpenChange={closeDialog}
        open={dialog === "sort"}
        workspaceId={id}
      />
    </>
  );
}
