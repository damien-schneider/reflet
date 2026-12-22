"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { ArrowSquareOut } from "@phosphor-icons/react";
import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import Link from "next/link";
import { PaneFooter } from "@/features/changelog/components/publication/pane-footer";
import type { Publication } from "@/features/changelog/hooks/publication/use-publication";
import { publicReleaseHref } from "@/features/changelog/lib/releases/release-links";

interface OnlineFooterProps {
  orgSlug: string;
  publication: Publication;
  release: Doc<"releases">;
}

export function OnlineFooter({
  orgSlug,
  publication,
  release,
}: OnlineFooterProps) {
  return (
    <PaneFooter>
      <ButtonLink
        className="h-10.5 w-full"
        render={
          <Link
            href={publicReleaseHref(orgSlug, release._id)}
            target="_blank"
          />
        }
        size="md"
        variant="surface"
      >
        See it on your changelog
        <ArrowSquareOut aria-hidden="true" />
      </ButtonLink>
      <Button
        className="self-center"
        disabled={publication.isBusy}
        onClick={publication.unpublish}
        variant="quiet"
      >
        Take it offline
      </Button>
    </PaneFooter>
  );
}
