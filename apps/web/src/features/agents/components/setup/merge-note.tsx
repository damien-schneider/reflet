"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { GitMerge } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import Link from "next/link";
import { useProjectContext } from "@/features/project/components/project-context";
import { useSideQuery } from "@/hooks/use-side-query";

/** Whether a merge moves the request, and what the pull request has to say. */
export function MergeNote() {
  const { isAdmin, organizationId, orgSlug } = useProjectContext();
  const { data: status } = useSideQuery(
    api.integrations.github.queries.getConnectionStatus,
    {
      organizationId,
    }
  );
  if (!status) {
    return null;
  }
  const repository =
    status.isConnected && status.hasRepository
      ? status.repositoryFullName
      : undefined;

  return (
    <div className="bg-well flex flex-wrap items-center gap-3 rounded-xl px-4 py-3.5">
      <GitMerge
        aria-hidden="true"
        className="text-muted-foreground size-4 shrink-0"
      />
      <div className="flex min-w-0 flex-1 basis-56 flex-col gap-0.5">
        <Text as="p" size="label" weight="medium">
          {repository
            ? "Merges ship the request"
            : "Let merges ship the request"}
        </Text>
        <Text as="p" className="text-pretty" size="caption" tone="muted">
          {repository
            ? `GitHub is connected to ${repository}. When a pull request that says fixes reflet:<request ID> is merged, its request is shipped. The agent writes that line for you.`
            : "Connect GitHub, and a merged pull request that names its request marks it shipped."}
        </Text>
      </div>
      {repository || !isAdmin ? null : (
        <ButtonLink
          render={<Link href={`/dashboard/${orgSlug}/project/github`} />}
          size="xs"
          variant="surface"
        >
          Connect GitHub
        </ButtonLink>
      )}
    </div>
  );
}
