"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { toast } from "@ctrl-ui/react/ui/toast";
import {
  ArrowSquareInIcon,
  DotsThreeIcon,
  LinkSimpleIcon,
  SealCheckIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import type { IdeaDetail } from "@/features/portal/idea/use-idea";
import type { Portal } from "@/features/portal/lib/portal-request";
import type { PortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";

const copyLink = async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    toast.success("Link copied");
  } catch {
    toast.error("Couldn't copy it. Copy the address from your browser.");
  }
};

export function IdeaMenu({
  idea,
  portal: { basePath, links, org },
  viewer,
}: {
  idea: IdeaDetail;
  portal: Portal;
  viewer: PortalViewer;
}) {
  const isTeam = viewer.kind === "person" && viewer.isTeam;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label="More about this idea"
            className="-me-1.5 pointer-coarse:min-h-11"
            iconOnly
            variant="ghost"
          >
            <DotsThreeIcon aria-hidden="true" weight="bold" />
          </Button>
        }
      />
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={copyLink}>
          <LinkSimpleIcon aria-hidden="true" />
          Copy link
        </DropdownMenuItem>
        {idea.status === "completed" ? (
          <DropdownMenuItem render={<Link href={links.shipped(idea._id)} />}>
            <SealCheckIcon aria-hidden="true" />
            Share that it shipped
          </DropdownMenuItem>
        ) : null}
        {isTeam && basePath !== "" ? (
          <DropdownMenuItem
            render={
              <Link href={`/dashboard/${org.slug}/feedback/${idea._id}`} />
            }
          >
            <ArrowSquareInIcon aria-hidden="true" />
            Open in the dashboard
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
