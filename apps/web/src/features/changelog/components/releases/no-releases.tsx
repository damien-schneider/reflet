"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import Link from "next/link";
import { ProductIcon } from "@/components/brand/product-icon";
import { EmptyState } from "@/components/state/empty-state";
import { BackfillDialog } from "@/features/changelog/components/backfill/backfill-dialog";
import { changelogLinks } from "@/features/changelog/lib/releases/release-links";

interface NoReleasesProps {
  isAdmin: boolean;
  isPublic: boolean;
  organizationId: Id<"organizations">;
  orgSlug: string;
}

/** Where past releases come from, or how to get there. */
function GithubStart({
  organizationId,
  orgSlug,
}: Pick<NoReleasesProps, "organizationId" | "orgSlug">) {
  const connection = useQuery(api.integrations.github.queries.getConnection, {
    organizationId,
  });
  if (connection === undefined) {
    return null;
  }
  const repository = connection?.repositoryFullName;
  return repository ? (
    <BackfillDialog organizationId={organizationId} repository={repository}>
      <Button size="md" variant="ghost">
        Bring in past releases from {repository}
      </Button>
    </BackfillDialog>
  ) : (
    <ButtonLink
      render={<Link href={changelogLinks(orgSlug).setup} />}
      size="md"
      variant="ghost"
    >
      Set up releases from GitHub
    </ButtonLink>
  );
}

export function NoReleases({
  isAdmin,
  isPublic,
  organizationId,
  orgSlug,
}: NoReleasesProps) {
  return (
    <EmptyState
      action={
        isAdmin ? (
          <div className="flex flex-col items-center gap-2">
            <ButtonLink
              render={<Link href={changelogLinks(orgSlug).new} />}
              size="md"
              variant="surface"
            >
              Write your first release
            </ButtonLink>
            <GithubStart organizationId={organizationId} orgSlug={orgSlug} />
          </div>
        ) : undefined
      }
      className="flex-1"
      description={
        isPublic
          ? "Tell people what changed. It goes on your public changelog, and on Pro the people who asked for it get an email."
          : "Tell your team what changed. Customers can read it too, once your workspace is public."
      }
      icon={<ProductIcon className="size-6" name="changelog" />}
      title="No releases yet"
    />
  );
}
