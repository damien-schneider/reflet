"use client";

import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { ArrowLink } from "@/components/list/arrow-link";
import { BranchRow } from "@/features/changelog/components/settings/branch-row";
import { GithubExchange } from "@/features/changelog/components/settings/github-exchange";
import { SwitchRow } from "@/features/changelog/components/settings/switch-row";
import type { ChangelogSettings } from "@/features/changelog/hooks/settings/use-changelog-settings";
import { changelogLinks } from "@/features/changelog/lib/releases/release-links";
import { ConnectActions } from "@/features/github/components/connection/connect-actions";
import { BringInReleases } from "@/features/github/components/sync/bring-in-releases";
import type { GitHubStatus } from "@/features/github/lib/github-connection";
import { useProjectContext } from "@/features/project/components/project-context";
import { SettingsSection } from "@/features/project/components/settings-page";

interface GithubSectionProps {
  onChange: (changes: ChangelogSettings) => void;
  settings: ChangelogSettings | undefined;
}

function NoRepository({ status }: { status: GitHubStatus }) {
  const { isAdmin, orgSlug } = useProjectContext();
  const isHalfway = status.isConnected || status.isOwnerLeft;
  return (
    <div className="flex flex-col items-start gap-3">
      <Text as="p" className="max-w-prose text-pretty" tone="muted">
        Connect the repository you ship from. Reflet writes the notes from your
        commits, and releases can go both ways.
      </Text>
      {isAdmin && !isHalfway ? <ConnectActions label="Connect GitHub" /> : null}
      {isHalfway ? (
        <ArrowLink href={changelogLinks(orgSlug).github}>
          {status.isOwnerLeft ? "Reconnect GitHub" : "Choose a repository"}
        </ArrowLink>
      ) : null}
    </div>
  );
}

function RepositoryRows({
  onChange,
  repository,
  settings,
  status,
}: GithubSectionProps & { repository: string; status: GitHubStatus }) {
  return (
    <>
      <BranchRow
        branch={settings?.targetBranch}
        onChange={(targetBranch) => onChange({ targetBranch })}
      />
      <SwitchRow
        hint="With the same title, version and text. You can still turn it off for one release."
        isOn={settings?.pushToGithubOnPublish === true}
        label="Create a GitHub release when you publish"
        onChange={(pushToGithubOnPublish) =>
          onChange({ pushToGithubOnPublish })
        }
      />
      <BringInReleases status={status}>
        <SwitchRow
          hint="The people who follow your releases get the email. When this is off, they wait in your drafts. Pre-releases always wait."
          isOn={settings?.autoPublishImported !== false}
          label="Publish them right away"
          onChange={(autoPublishImported) => onChange({ autoPublishImported })}
        />
      </BringInReleases>
      <GithubExchange repository={repository} />
    </>
  );
}

export function GithubSection({ onChange, settings }: GithubSectionProps) {
  const { organizationId } = useProjectContext();
  const status = useQuery(api.integrations.github.queries.getConnectionStatus, {
    organizationId,
  });
  const repository =
    status?.isConnected && !status.isOwnerLeft
      ? status.repositoryFullName
      : undefined;

  return (
    <SettingsSection
      description={repository ?? "Where your code is."}
      layout="beside"
      title="GitHub"
    >
      {status ? null : <Skeleton className="h-24 w-full" />}
      {status && repository ? (
        <RepositoryRows
          onChange={onChange}
          repository={repository}
          settings={settings}
          status={status}
        />
      ) : null}
      {status && !repository ? <NoRepository status={status} /> : null}
    </SettingsSection>
  );
}
