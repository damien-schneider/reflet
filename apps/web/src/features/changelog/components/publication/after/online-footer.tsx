"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { ArrowUpRight } from "@phosphor-icons/react";
import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import Link from "next/link";
import type { Ref } from "react";
import { PaneFooter } from "@/features/changelog/components/publication/pane-footer";
import type { Publication } from "@/features/changelog/hooks/publication/use-publication";
import { publicReleaseHref } from "@/features/changelog/lib/releases/release-links";

interface OnlineFooterProps {
  orgSlug: string;
  publication: Publication;
  quietRef: Ref<HTMLButtonElement>;
  release: Doc<"releases">;
}

export function OnlineFooter({
  orgSlug,
  publication,
  quietRef,
  release,
}: OnlineFooterProps) {
  return (
    <PaneFooter>
      <ButtonLink
        className="w-full"
        render={
          <Link
            href={publicReleaseHref(orgSlug, release._id)}
            target="_blank"
          />
        }
        size="lg"
        variant="surface"
      >
        See it on your changelog
        <ArrowUpRight aria-hidden="true" />
      </ButtonLink>
      <Button
        className="self-center"
        disabled={publication.isBusy}
        focusableWhenDisabled
        onClick={publication.unpublish}
        ref={quietRef}
        variant="quiet"
      >
        Take it offline
      </Button>
    </PaneFooter>
  );
}
