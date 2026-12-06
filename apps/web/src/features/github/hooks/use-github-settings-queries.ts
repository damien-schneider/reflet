"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";

interface UseGitHubSettingsQueriesProps {
  orgId: Id<"organizations"> | undefined;
}

export function useGitHubSettingsQueries({
  orgId,
}: UseGitHubSettingsQueriesProps) {
  const connectionStatus = useQuery(
    api.integrations.github.queries.getConnectionStatus,
    orgId ? { organizationId: orgId } : "skip"
  );
  const githubReleases = useQuery(
    api.integrations.github.queries.listGithubReleases,
    orgId ? { organizationId: orgId } : "skip"
  );
  const issueSyncStatus = useQuery(
    api.integrations.github.issues.getIssueSyncStatus,
    orgId ? { organizationId: orgId } : "skip"
  );
  const labelMappings = useQuery(
    api.integrations.github.issues.getLabelMappings,
    orgId ? { organizationId: orgId } : "skip"
  );
  const tags = useQuery(
    api.feedback.tags.list,
    orgId ? { organizationId: orgId } : "skip"
  );
  const statuses = useQuery(
    api.organizations.statuses.list,
    orgId ? { organizationId: orgId } : "skip"
  );

  return {
    connectionStatus,
    githubReleases,
    issueSyncStatus,
    labelMappings,
    statuses,
    tags,
  };
}
