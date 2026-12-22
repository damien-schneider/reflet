"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { BringInReleases } from "@/features/github/components/sync/bring-in-releases";
import { SyncedReleases } from "@/features/github/components/sync/synced-releases";
import type { GitHubStatus } from "@/features/github/lib/github-connection";
import { useProjectContext } from "@/features/project/components/project-context";
import { SettingsSection } from "@/features/project/components/settings-page";

export function ReleasesSection({ status }: { status: GitHubStatus }) {
  const { organizationId } = useProjectContext();
  const releases = useQuery(
    api.integrations.github.queries.listGithubReleases,
    { organizationId }
  );

  return (
    <SettingsSection
      description="What you publish on GitHub, in your changelog."
      title="Releases"
    >
      <BringInReleases status={status} />
      <SyncedReleases releases={releases} />
    </SettingsSection>
  );
}
