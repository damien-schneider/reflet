"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { Sparkle } from "@phosphor-icons/react";
import Link from "next/link";
import { GithubMark } from "@/components/brand/github-mark";
import type { ReleaseNotes } from "@/features/changelog/hooks/editor/use-release-notes";
import { changelogLinks } from "@/features/changelog/lib/releases/release-links";

interface WriteFromCommitsProps {
  notes: ReleaseNotes;
  orgSlug: string;
}

/** Only there when there is something to read: a repository. */
export function WriteFromCommits({ notes, orgSlug }: WriteFromCommitsProps) {
  const { connection, repository, start } = notes;
  if (!connection) {
    return null;
  }
  if (!repository) {
    return (
      <ButtonLink
        render={<Link href={changelogLinks(orgSlug).github} />}
        variant="ghost"
      >
        <GithubMark />
        Choose a repository
      </ButtonLink>
    );
  }
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            aria-label="Write from your commits"
            onClick={start}
            variant="ghost"
          >
            <Sparkle aria-hidden="true" />
            <span className="max-sm:hidden">Write from your commits</span>
          </Button>
        }
      />
      <TooltipContent>
        Reads what changed in {repository} and drafts the text
      </TooltipContent>
    </Tooltip>
  );
}
